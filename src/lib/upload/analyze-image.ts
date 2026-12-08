import type { PaletteEntry } from "@/lib/color/extract-palette"
import { suggestColors, type StandardColor } from "@/lib/color/match-color"
import { OCR_PASSES, type OcrPass, type PassGeometry } from "@/lib/ocr/preprocess"
import { sizesFromLines, type LocatedCandidate } from "@/lib/ocr/read-lines"
import { createLimiter } from "@/lib/upload/limiter"
import type { AnalyzeRequest, AnalyzeResponse } from "@/lib/upload/analyze.worker"

/**
 * Client-side suggestions for one photo (CLAUDE.md §7): palette → standard colours, then
 * OCR passes until a size is read. Machines only suggest: every failure resolves to a
 * result with `ocrStatus: "failed" | "skipped"`, never a rejection that blocks saving.
 */

export type AnalysisResult = {
  paletteHex: string[]
  colors: string[]
  colorShares: Record<string, number>
  candidates: LocatedCandidate[]
  ocrStatus: "done" | "failed" | "skipped"
  ocrText: string | null
  /** Tesseract confidence (0–100) of the line the best size came from. */
  ocrConfidence: number | null
  /** False when the browser could not decode the file (e.g. HEIC outside Safari). */
  decoded: boolean
}

const MAX_PALETTE = 5
const OCR_TEXT_LIMIT = 4000

type Pending = { resolve: (r: AnalyzeResponse) => void }
let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, Pending>()

function getWorker(): Worker {
  if (worker) return worker
  worker = new Worker(new URL("./analyze.worker.ts", import.meta.url), { type: "module" })
  worker.onmessage = (event: MessageEvent<AnalyzeResponse>) => {
    pending.get(event.data.id)?.resolve(event.data)
    pending.delete(event.data.id)
  }
  worker.onerror = () => {
    for (const [id, p] of pending) p.resolve({ id, ok: false, error: "WorkerError" })
    pending.clear()
    worker?.terminate()
    worker = null
  }
  return worker
}

type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never

function call(request: WithoutId<AnalyzeRequest>): Promise<AnalyzeResponse> {
  const id = nextId++
  return new Promise((resolve) => {
    pending.set(id, { resolve })
    getWorker().postMessage({ ...request, id } as AnalyzeRequest)
  })
}

async function palette(file: Blob): Promise<PaletteEntry[] | null> {
  const response = await call({ kind: "palette", file })
  return response.ok && response.kind === "palette" ? response.palette : null
}

async function ocrPass(
  file: Blob,
  pass: OcrPass
): Promise<{ image: Blob; geometry: PassGeometry; width: number; height: number } | null> {
  const response = await call({ kind: "ocr-pass", file, pass })
  return response.ok && response.kind === "ocr-pass" ? response : null
}

const limit = createLimiter(3)

export function analyzeImage(file: Blob, standardColors: StandardColor[]): Promise<AnalysisResult> {
  return limit(() => runAnalysis(file, standardColors))
}

async function runAnalysis(file: Blob, standardColors: StandardColor[]): Promise<AnalysisResult> {
  const clusters = await palette(file).catch(() => null)
  if (!clusters) {
    return {
      paletteHex: [],
      colors: [],
      colorShares: {},
      candidates: [],
      ocrStatus: "skipped",
      ocrText: null,
      ocrConfidence: null,
      decoded: false,
    }
  }
  const suggestion = standardColors.length ? suggestColors(clusters, standardColors) : { slugs: [], shares: {} }
  const base = {
    paletteHex: clusters.slice(0, MAX_PALETTE).map((c) => c.hex),
    colors: suggestion.slugs,
    colorShares: suggestion.shares,
    decoded: true,
  }

  try {
    const { recognize } = await import("@/lib/ocr/tesseract")
    const texts: string[] = []
    for (const pass of OCR_PASSES) {
      const prepared = await ocrPass(file, pass)
      if (!prepared) break
      const result = await recognize(prepared.image)
      if (result.text.trim()) texts.push(result.text.trim())
      const candidates = sizesFromLines(result.lines, prepared.geometry, prepared.width, prepared.height)
      if (candidates.length) {
        return {
          ...base,
          candidates,
          ocrStatus: "done",
          ocrText: candidates.map((c) => c.raw).join("\n").slice(0, OCR_TEXT_LIMIT),
          // 0–1, as stored in images.ocr_confidence (check constraint).
          ocrConfidence: Math.round(candidates[0]!.confidence * 100) / 100,
        }
      }
    }
    // Read fine but no size printed on the photo: still "done", nothing to suggest.
    return {
      ...base,
      candidates: [],
      ocrStatus: "done",
      ocrText: texts.join("\n").slice(0, OCR_TEXT_LIMIT) || null,
      ocrConfidence: null,
    }
  } catch {
    return { ...base, candidates: [], ocrStatus: "failed", ocrText: null, ocrConfidence: null }
  }
}
