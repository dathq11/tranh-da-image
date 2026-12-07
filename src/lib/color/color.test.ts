import { describe, expect, it } from "vitest"

import { brighten, extractPalette, kMeans, samplePixels, toHex } from "@/lib/color/extract-palette"
import { nearestColor, suggestColors, type StandardColor } from "@/lib/color/match-color"

/** Seed palette (supabase/seed.sql). */
const PALETTE: StandardColor[] = [
  { slug: "trang", hex: "#F4F3EF" },
  { slug: "kem", hex: "#E6D8BE" },
  { slug: "xam", hex: "#9C9C98" },
  { slug: "den", hex: "#1E1E1E" },
  { slug: "nau", hex: "#7A5436" },
  { slug: "vang", hex: "#D6B04C" },
  { slug: "cam", hex: "#C9773B" },
  { slug: "do", hex: "#9E3A32" },
  { slug: "hong", hex: "#D7A3A2" },
  { slug: "xanh-la", hex: "#4F7A52" },
  { slug: "xanh-duong", hex: "#3E6B96" },
  { slug: "tim", hex: "#6E5582" },
  { slug: "da-sac", hex: "#B5AFA4" },
]

/** w×h RGBA image filled by `paint(x, y)`. */
function image(w: number, h: number, paint: (x: number, y: number) => [number, number, number, number?]) {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [r, g, b, a = 255] = paint(x, y)
      data.set([r, g, b, a], (y * w + x) * 4)
    }
  return data
}

describe("nearestColor (ΔE2000)", () => {
  it.each([
    ["#ECEAE4", "trang"], // white marble
    ["#DCCBA8", "kem"], // beige travertine
    ["#8F8F8A", "xam"], // grey granite
    ["#2A2A2A", "den"], // black granite
    ["#6B4A30", "nau"], // brown
    ["#C9A23F", "vang"], // gold vein
    ["#3B6E99", "xanh-duong"], // blue
    ["#55805A", "xanh-la"], // green onyx
    ["#B03E33", "do"], // red
    ["#C4BFB5", "kem"], // warm light grey leans beige, not "Đa sắc"
  ])("%s → %s", (hex, slug) => {
    expect(nearestColor(hex, PALETTE)?.slug).toBe(slug)
  })

  it("never matches the multicolour pattern by distance", () => {
    expect(nearestColor("#B5AFA4", PALETTE)?.slug).not.toBe("da-sac")
  })

  it("handles an empty palette", () => {
    expect(nearestColor("#ffffff", [])).toBeNull()
  })
})

describe("suggestColors", () => {
  it("keeps colours covering ≥ 15%, merged per slug, max 3", () => {
    const result = suggestColors(
      [
        { hex: "#ECEAE4", share: 0.4 },
        { hex: "#F0EEEA", share: 0.2 },
        { hex: "#8F8F8A", share: 0.25 },
        { hex: "#C9A23F", share: 0.1 },
        { hex: "#2A2A2A", share: 0.05 },
      ],
      PALETTE
    )
    expect(result.slugs).toEqual(["trang", "xam"])
    expect(result.shares).toEqual({ trang: 0.6, xam: 0.25 })
  })

  it("suggests 'Đa sắc' when four or more hues each cover ≥ 10%", () => {
    const result = suggestColors(
      [
        { hex: "#2A2A2A", share: 0.3 },
        { hex: "#C9A23F", share: 0.25 },
        { hex: "#6B4A30", share: 0.2 },
        { hex: "#ECEAE4", share: 0.15 },
        { hex: "#3B6E99", share: 0.1 },
      ],
      PALETTE
    )
    expect(result.slugs).toEqual(["den", "vang", "da-sac"])
  })

  it("nothing above the threshold → no suggestion", () => {
    expect(suggestColors([], PALETTE).slugs).toEqual([])
  })
})

describe("extractPalette", () => {
  it("finds the two halves of a two-tone slab with their shares", () => {
    const data = image(100, 100, (x) => (x < 50 ? [236, 234, 228] : [42, 42, 42]))
    const palette = extractPalette(data, 100, 100, { k: 2, margin: 0, normalizeExposure: false })
    expect(palette.map((p) => p.hex).sort()).toEqual(["#2a2a2a", "#eceae4"])
    expect(palette[0]!.share).toBeCloseTo(0.5, 1)
  })

  it("ignores the margin (floor/wall) and glare", () => {
    const data = image(100, 100, (x, y) => {
      if (x < 10 || x >= 90 || y < 10 || y >= 90) return [0, 0, 255]
      return x === 50 ? [255, 255, 255] : [143, 143, 138]
    })
    const palette = extractPalette(data, 100, 100, { k: 3, normalizeExposure: false })
    expect(palette).toEqual([{ hex: "#8f8f8a", share: 1 }])
  })

  it("skips transparent pixels and copes with empty input", () => {
    const data = image(10, 10, () => [10, 10, 10, 0])
    expect(samplePixels(data, 10, 10, { margin: 0 })).toEqual([])
    expect(kMeans([])).toEqual([])
  })

  it("is deterministic", () => {
    const data = image(60, 40, (x, y) => [(x * 4) % 256, (y * 6) % 256, 120])
    expect(extractPalette(data, 60, 40)).toEqual(extractPalette(data, 60, 40))
  })

  it("brightens light stones under warehouse light, capped at ×1.3", () => {
    const greyishWhite: [number, number, number][] = Array.from({ length: 50 }, () => [190, 189, 183])
    const [r] = brighten(greyishWhite)[0]!
    expect(r).toBeGreaterThan(240)
    const dim: [number, number, number][] = Array.from({ length: 50 }, () => [150, 150, 150])
    expect(brighten(dim)[0]![0]).toBeCloseTo(195, 0)
  })

  it("leaves dark stones as they are", () => {
    const dark: [number, number, number][] = Array.from({ length: 50 }, () => [60, 55, 50])
    expect(brighten(dark)).toEqual(dark)
  })

  it("toHex rounds and pads", () => {
    expect(toHex([0, 15.6, 255])).toBe("#0010ff")
  })
})
