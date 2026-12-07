/**
 * OCR pre-processing (CLAUDE.md §7: grayscale + contrast + 2× on the text area). Pure
 * pixel functions so the Web Worker and the unit tests share them.
 *
 * Passes, tried in order until a size is found (labels on the sample photos sit low in the frame):
 * - full:   whole photo ≤ 1600 px, grayscale + contrast stretch;
 * - bottom: lower 40 %, upscaled 2×, grayscale + stretch;
 * - bright: lower 40 %, 2×, only near-white pixels kept and inverted (white text printed on the photo).
 */

export const OCR_PASSES = ["full", "bottom", "bright"] as const
export type OcrPass = (typeof OCR_PASSES)[number]

const FULL_MAX_WIDTH = 1600
const REGION_TOP = 0.6
const REGION_SCALE = 2
const REGION_MAX_WIDTH = 2400
export const BRIGHT_THRESHOLD = 215

export type PassGeometry = {
  /** Source rectangle in image pixels. */
  sx: number
  sy: number
  sw: number
  sh: number
  /** Output canvas size. */
  dw: number
  dh: number
}

export function passGeometry(pass: OcrPass, width: number, height: number): PassGeometry {
  if (pass === "full") {
    const scale = Math.min(1, FULL_MAX_WIDTH / width)
    return { sx: 0, sy: 0, sw: width, sh: height, dw: Math.round(width * scale), dh: Math.round(height * scale) }
  }
  const sy = Math.round(height * REGION_TOP)
  const sh = height - sy
  const scale = Math.min(REGION_SCALE, REGION_MAX_WIDTH / width)
  return { sx: 0, sy, sw: width, sh, dw: Math.round(width * scale), dh: Math.round(sh * scale) }
}

function luminance(data: Uint8ClampedArray, i: number): number {
  return 0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!
}

/** In place: grayscale, then stretch the 1st–99th percentile to the full 0–255 range. */
export function grayscaleStretch(data: Uint8ClampedArray): void {
  const histogram = new Array<number>(256).fill(0)
  const pixels = data.length / 4
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.round(luminance(data, i))
    data[i] = value
    histogram[value]! += 1
  }
  let low = 0
  let high = 255
  for (let seen = 0, v = 0; v < 256; v++) {
    seen += histogram[v]!
    if (seen >= pixels * 0.01) {
      low = v
      break
    }
  }
  for (let seen = 0, v = 255; v >= 0; v--) {
    seen += histogram[v]!
    if (seen >= pixels * 0.01) {
      high = v
      break
    }
  }
  const range = Math.max(1, high - low)
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.min(255, Math.max(0, ((data[i]! - low) * 255) / range))
    data[i] = data[i + 1] = data[i + 2] = value
    data[i + 3] = 255
  }
}

/** In place: near-white pixels become black text, everything else white background. */
export function brightTextMask(data: Uint8ClampedArray, threshold = BRIGHT_THRESHOLD): void {
  for (let i = 0; i < data.length; i += 4) {
    const value = luminance(data, i) >= threshold ? 0 : 255
    data[i] = data[i + 1] = data[i + 2] = value
    data[i + 3] = 255
  }
}

/** Box of an OCR line in the pass canvas → fractions (0–1) of the whole image. */
export function toImageFraction(
  bbox: { x0: number; y0: number; x1: number; y1: number },
  geometry: PassGeometry,
  width: number,
  height: number
): { x: number; y: number; w: number; h: number } {
  const scaleX = geometry.sw / geometry.dw
  const scaleY = geometry.sh / geometry.dh
  const fraction = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 10_000) / 10_000
  const x = fraction((geometry.sx + bbox.x0 * scaleX) / width)
  const y = fraction((geometry.sy + bbox.y0 * scaleY) / height)
  return {
    x,
    y,
    w: fraction(fraction((geometry.sx + bbox.x1 * scaleX) / width) - x),
    h: fraction(fraction((geometry.sy + bbox.y1 * scaleY) / height) - y),
  }
}
