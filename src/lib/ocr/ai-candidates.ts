import { MAX_SIDE_CM, MIN_SIDE_CM, parseSizes, type SizeCandidate } from "@/lib/ocr/parse-size"

/** What the vision model returns for one photo (see ai-vision.ts). */
export type AiSizeReading = {
  /** The size label as printed on the photo, e.g. "Cao 303. Rộng 346"; "" when none. */
  sizeText: string
  widthCm: number | null
  heightCm: number | null
}

/** The model reads printed text far better than Tesseract, so trust it above a typed label. */
const AI_CONFIDENCE = 0.95

const plausible = (side: number | null): side is number =>
  side !== null && Number.isFinite(side) && side >= MIN_SIDE_CM && side <= MAX_SIDE_CM

const round1 = (value: number) => Math.round(value * 10) / 10

/**
 * Turns the model's answer into size candidates (Rộng × Cao, cm). The printed text goes
 * through the same tested parser as Tesseract output, so label order (Cao before Rộng),
 * mm/m and the 5–500 cm range follow one set of rules; the model's own numbers are the
 * fallback when the text alone does not parse.
 */
export function aiCandidates(reading: AiSizeReading): SizeCandidate[] {
  const text = reading.sizeText.trim()
  const parsed = text
    ? parseSizes(text).map((candidate) => ({ ...candidate, raw: text, confidence: AI_CONFIDENCE }))
    : []
  if (parsed.length) return parsed

  const { widthCm, heightCm } = reading
  if (!plausible(widthCm) || !plausible(heightCm)) return []
  const w = round1(widthCm)
  const h = round1(heightCm)
  return [{ w, h, raw: text || `${w} x ${h}`, confidence: AI_CONFIDENCE }]
}
