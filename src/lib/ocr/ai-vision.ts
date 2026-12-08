import "server-only"

import { z } from "zod"

import type { AiSizeReading } from "@/lib/ocr/ai-candidates"

/**
 * Reads the printed size off a stone photo with an OpenAI vision model (Responses API,
 * structured output). Server only: the key never reaches the browser, and neither the key
 * nor the image is logged.
 */

const OPENAI_URL = "https://api.openai.com/v1/responses"
/** Fast and accurate on our sample photos (≈1 s each); override with OPENAI_OCR_MODEL. */
const DEFAULT_MODEL = "gpt-5.4-mini"
const TIMEOUT_MS = 20_000

const PROMPT = [
  "Ảnh chụp mẫu tranh đá. Tìm chữ in trên ảnh ghi kích thước sản phẩm",
  "(vd 'Cao 303. Rộng 346', 'Cao 197*Rộng 303', '120x240', 'KT: 60x120').",
  "Chép nguyên văn dòng chữ đó vào size_text, giữ thứ tự và nhãn Cao/Rộng.",
  "width_cm = chiều Rộng, height_cm = chiều Cao, đơn vị cm (mm thì chia 10, m thì nhân 100).",
  "Dạng 'AxB' không có nhãn: A là rộng, B là cao.",
  "Không có kích thước thì để size_text rỗng và hai số null. Không đoán.",
].join(" ")

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["size_text", "width_cm", "height_cm"],
  properties: {
    size_text: { type: "string" },
    width_cm: { type: ["number", "null"] },
    height_cm: { type: ["number", "null"] },
  },
} as const

const answerSchema = z.object({
  size_text: z.string().max(500),
  width_cm: z.number().nullable(),
  height_cm: z.number().nullable(),
})

const responseSchema = z.object({
  output: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    })
  ),
})

export class AiOcrUnavailableError extends Error {
  constructor() {
    super("AI OCR is not configured")
    this.name = "AiOcrUnavailableError"
  }
}

export class AiOcrError extends Error {
  constructor(readonly reason: string) {
    super(`AI OCR failed: ${reason}`)
    this.name = "AiOcrError"
  }
}

export async function readSizeWithAi(image: Uint8Array, mime: string): Promise<AiSizeReading> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new AiOcrUnavailableError()

  const dataUrl = `data:${mime};base64,${Buffer.from(image).toString("base64")}`
  let response: Response
  try {
    response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_OCR_MODEL || DEFAULT_MODEL,
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: PROMPT },
              { type: "input_image", image_url: dataUrl, detail: "high" },
            ],
          },
        ],
        text: { format: { type: "json_schema", name: "stone_size", strict: true, schema: SCHEMA } },
        max_output_tokens: 2000,
        store: false,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
  } catch (error) {
    throw new AiOcrError(error instanceof Error ? error.name : "network")
  }
  if (!response.ok) throw new AiOcrError(`status ${response.status}`)

  const body = responseSchema.safeParse(await response.json().catch(() => null))
  if (!body.success) throw new AiOcrError("unexpected response")
  const text = body.data.output
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .find((part) => part.type === "output_text")?.text
  if (!text) throw new AiOcrError("empty answer")

  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new AiOcrError("invalid JSON")
  }
  const answer = answerSchema.safeParse(json)
  if (!answer.success) throw new AiOcrError("invalid answer")
  return { sizeText: answer.data.size_text, widthCm: answer.data.width_cm, heightCm: answer.data.height_cm }
}
