import { differenceCiede2000, parse, type Color } from "culori"

import type { PaletteEntry } from "@/lib/color/extract-palette"

/**
 * Maps extracted clusters to the standard colour list (CLAUDE.md §7) by ΔE2000 in Lab.
 * Pure; the palette comes from the `colors` table.
 */

export type StandardColor = { slug: string; hex: string }

export type ColorSuggestion = {
  slugs: string[]
  /** Share (0–1) behind each suggested slug, for the confidence badge. */
  shares: Record<string, number>
}

/** "Đa sắc/Vân mây" describes a pattern, not a hue: never matched by distance. */
export const MULTICOLOR_SLUG = "da-sac"
const MIN_SHARE = 0.15
const MAX_SUGGESTIONS = 3
/** Distinct hues each covering this much → suggest "Đa sắc". */
const MULTICOLOR_MIN_SHARE = 0.1
const MULTICOLOR_MIN_HUES = 4

const deltaE = differenceCiede2000()

function toColor(hex: string): Color {
  const color = parse(hex)
  if (!color) throw new Error(`Invalid colour: ${hex}`)
  return color
}

export function nearestColor(hex: string, palette: StandardColor[]): { slug: string; deltaE: number } | null {
  const target = toColor(hex)
  let best: { slug: string; deltaE: number } | null = null
  for (const standard of palette) {
    if (standard.slug === MULTICOLOR_SLUG) continue
    const distance = deltaE(target, toColor(standard.hex))
    if (!best || distance < best.deltaE) best = { slug: standard.slug, deltaE: distance }
  }
  return best
}

/** Colours covering ≥ 15% of the slab, at most 3, largest first. */
export function suggestColors(clusters: PaletteEntry[], palette: StandardColor[]): ColorSuggestion {
  const shares: Record<string, number> = {}
  for (const cluster of clusters) {
    const match = nearestColor(cluster.hex, palette)
    if (match) shares[match.slug] = (shares[match.slug] ?? 0) + cluster.share
  }

  const ranked = Object.entries(shares).sort((a, b) => b[1] - a[1])
  const slugs = ranked
    .filter(([, share]) => share >= MIN_SHARE)
    .slice(0, MAX_SUGGESTIONS)
    .map(([slug]) => slug)

  const hues = ranked.filter(([, share]) => share >= MULTICOLOR_MIN_SHARE).length
  if (hues >= MULTICOLOR_MIN_HUES && palette.some((c) => c.slug === MULTICOLOR_SLUG)) {
    slugs.splice(MAX_SUGGESTIONS - 1, Infinity, MULTICOLOR_SLUG)
    shares[MULTICOLOR_SLUG] = ranked.reduce((sum, [, share]) => sum + share, 0)
  }

  return { slugs, shares: Object.fromEntries(slugs.map((slug) => [slug, Math.round((shares[slug] ?? 0) * 100) / 100])) }
}
