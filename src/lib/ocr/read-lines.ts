import { parseSizes, type SizeCandidate } from "@/lib/ocr/parse-size"
import { toImageFraction, type PassGeometry } from "@/lib/ocr/preprocess"

/** Region of the photo the size was read from (fractions 0–1), for the review preview. */
export type OcrBox = { x: number; y: number; w: number; h: number }

/** `box` is only known for Tesseract reads; the AI reader returns text, not a position. */
export type LocatedCandidate = SizeCandidate & { box?: OcrBox }

export type OcrLine = {
  text: string
  /** Tesseract line confidence, 0–100. */
  confidence: number
  bbox: { x0: number; y0: number; x1: number; y1: number }
}

/**
 * Parses each OCR line on its own: a line's confidence reflects the label far better
 * than the page score, which stone texture drags down.
 */
export function sizesFromLines(lines: OcrLine[], geometry: PassGeometry, width: number, height: number): LocatedCandidate[] {
  const best = new Map<string, LocatedCandidate>()
  for (const line of lines) {
    for (const candidate of parseSizes(line.text, { ocrConfidence: line.confidence })) {
      const key = `${candidate.w}x${candidate.h}`
      const current = best.get(key)
      if (!current || current.confidence < candidate.confidence) {
        best.set(key, { ...candidate, box: toImageFraction(line.bbox, geometry, width, height) })
      }
    }
  }
  return [...best.values()].sort((a, b) => b.confidence - a.confidence)
}
