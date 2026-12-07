/**
 * Dominant colours of a downscaled image (CLAUDE.md §7). Pure: takes RGBA pixels,
 * so it runs in a Web Worker on an OffscreenCanvas and in unit tests alike.
 */

export type PaletteEntry = {
  hex: string
  /** Share of the sampled area, 0–1. */
  share: number
}

type Rgb = [number, number, number]

export type ExtractOptions = {
  k?: number
  /** Margin (0–0.5) cut from each side: photos have floor/wall around the slab. */
  margin?: number
  maxSamples?: number
  iterations?: number
  /**
   * Brighten so the 98th-percentile luminance reaches ~white (capped): slabs are shot
   * under warehouse lights, where white marble otherwise reads as grey.
   */
  normalizeExposure?: boolean
}

const DEFAULTS = { k: 5, margin: 0.1, maxSamples: 6000, iterations: 12, normalizeExposure: true }
const EXPOSURE_TARGET = 245
const EXPOSURE_MAX_GAIN = 1.3
const LIGHT_STONE_MEDIAN = 128

/** Near-absolute white/black: glare, label boxes and frames rather than stone. */
function isExtreme([r, g, b]: Rgb): boolean {
  return (r > 250 && g > 250 && b > 250) || (r < 6 && g < 6 && b < 6)
}

function distance2(a: Rgb, b: Rgb): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
}

export function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
}

/** Pixels of the central region, evenly subsampled; extreme pixels dropped. */
export function samplePixels(data: ArrayLike<number>, width: number, height: number, options: ExtractOptions = {}): Rgb[] {
  const { margin, maxSamples, normalizeExposure } = { ...DEFAULTS, ...options }
  const x0 = Math.floor(width * margin)
  const x1 = Math.ceil(width * (1 - margin))
  const y0 = Math.floor(height * margin)
  const y1 = Math.ceil(height * (1 - margin))
  const area = Math.max(1, (x1 - x0) * (y1 - y0))
  const step = Math.max(1, Math.floor(Math.sqrt(area / maxSamples)))

  const pixels: Rgb[] = []
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * width + x) * 4
      if ((data[i + 3] ?? 255) < 128) continue
      const pixel: Rgb = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]
      if (!isExtreme(pixel)) pixels.push(pixel)
    }
  }
  return normalizeExposure ? brighten(pixels) : pixels
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Light stones only: scales all pixels by one gain (keeps hue), at most ×1.3, never darkens. */
export function brighten(pixels: Rgb[]): Rgb[] {
  if (pixels.length === 0) return pixels
  const sorted = pixels.map(luminance).sort((a, b) => a - b)
  // Dark stones keep their exposure: their bright specks would otherwise wash them out.
  const median = sorted[Math.floor(sorted.length / 2)]!
  if (median < LIGHT_STONE_MEDIAN) return pixels
  const p98 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.98))]!
  const gain = Math.min(EXPOSURE_MAX_GAIN, p98 > 0 ? EXPOSURE_TARGET / p98 : 1)
  if (gain <= 1) return pixels
  return pixels.map(([r, g, b]) => [Math.min(255, r * gain), Math.min(255, g * gain), Math.min(255, b * gain)])
}

/**
 * k-means with deterministic k-means++ seeding (same image → same palette).
 * Returns clusters sorted by share, largest first; empty clusters are dropped.
 */
export function kMeans(pixels: Rgb[], options: ExtractOptions = {}): PaletteEntry[] {
  const { k, iterations } = { ...DEFAULTS, ...options }
  if (pixels.length === 0) return []

  // Seeding: first centre at the middle sample, then the farthest-weighted pixels in order.
  const centres: Rgb[] = [pixels[Math.floor(pixels.length / 2)]!]
  const nearest = pixels.map((p) => distance2(p, centres[0]!))
  while (centres.length < Math.min(k, pixels.length)) {
    let best = 0
    for (let i = 1; i < pixels.length; i++) if (nearest[i]! > nearest[best]!) best = i
    if (nearest[best] === 0) break
    const centre = pixels[best]!
    centres.push(centre)
    for (let i = 0; i < pixels.length; i++) nearest[i] = Math.min(nearest[i]!, distance2(pixels[i]!, centre))
  }

  const assignment = new Array<number>(pixels.length).fill(0)
  for (let iteration = 0; iteration < iterations; iteration++) {
    let moved = false
    for (let i = 0; i < pixels.length; i++) {
      let best = 0
      let bestDistance = Infinity
      for (let c = 0; c < centres.length; c++) {
        const d = distance2(pixels[i]!, centres[c]!)
        if (d < bestDistance) {
          bestDistance = d
          best = c
        }
      }
      if (assignment[i] !== best) {
        assignment[i] = best
        moved = true
      }
    }
    const sums = centres.map(() => [0, 0, 0, 0])
    pixels.forEach((p, i) => {
      const sum = sums[assignment[i]!]!
      sum[0]! += p[0]
      sum[1]! += p[1]
      sum[2]! += p[2]
      sum[3]! += 1
    })
    sums.forEach((sum, c) => {
      if (sum[3]! > 0) centres[c] = [sum[0]! / sum[3]!, sum[1]! / sum[3]!, sum[2]! / sum[3]!]
    })
    if (!moved && iteration > 0) break
  }

  const counts = centres.map(() => 0)
  for (const c of assignment) counts[c]! += 1
  return centres
    .map((centre, c) => ({ hex: toHex(centre), share: counts[c]! / pixels.length }))
    .filter((entry) => entry.share > 0)
    .sort((a, b) => b.share - a.share)
}

export function extractPalette(data: ArrayLike<number>, width: number, height: number, options: ExtractOptions = {}): PaletteEntry[] {
  return kMeans(samplePixels(data, width, height, options), options)
}
