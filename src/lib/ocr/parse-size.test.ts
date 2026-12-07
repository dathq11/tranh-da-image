import { describe, expect, it } from "vitest"

import { bestSize, normalizeOcrText, parseSizes } from "@/lib/ocr/parse-size"

const best = (text: string) => {
  const size = bestSize(parseSizes(text))
  return size ? `${size.w}x${size.h}` : null
}

describe("parseSizes — CLAUDE.md §7 formats", () => {
  it.each([
    ["120x240", "120x240"],
    ["120 x 240", "120x240"],
    ["120X240", "120x240"],
    ["120*240", "120x240"],
    ["120×240", "120x240"],
    ["120 x 240 cm", "120x240"],
    ["120cm x 240cm", "120x240"],
    ["1200x2400mm", "120x240"],
    ["1200 x 2400", "120x240"],
    ["1.2m x 2.4m", "120x240"],
    ["1,2 x 2,4 m", "120x240"],
    ["1.2 x 2.4", "120x240"],
    ["KT: 60x120", "60x120"],
    ["KT: 60-120", "60x120"],
    ["Size 60 - 120 cm", "60x120"],
    ["Kích thước: 80x80", "80x80"],
    ["60.5 x 120", "60.5x120"],
  ])("%s → %s", (text, expected) => {
    expect(best(text)).toBe(expected)
  })
})

describe("parseSizes — real sample photos (Cao … Rộng …, height first)", () => {
  it.each([
    ["297×196", "297x196"],
    ["Cao 303. Rông 346", "346x303"],
    ["Cao 268. Rông 336", "336x268"],
    ["Cao 273. Rộng 336", "336x273"],
    ["Cao 197*Rộng 303", "303x197"],
    ["CAO 197 * RỘNG 303", "303x197"],
    ["Rộng 346 cao 303", "346x303"],
    ["Cao 303 cm, rộng 346 cm", "346x303"],
    // Tesseract with the English model often drops or mangles the Vietnamese vowel.
    ["Cao 303. R6ng 346", "346x303"],
    ["Ca0 303. Rong 346", "346x303"],
  ])("%s → %s", (text, expected) => {
    expect(best(text)).toBe(expected)
  })
})

describe("parseSizes — OCR misreads", () => {
  it("O → 0 and l/I → 1 inside numbers, with lower confidence", () => {
    const [candidate] = parseSizes("12O x 24O")
    expect(candidate).toMatchObject({ w: 120, h: 240 })
    expect(candidate!.confidence).toBeLessThan(0.9)
    expect(best("l20 x 240")).toBe("120x240")
    expect(best("60xI20")).toBe("60x120")
  })

  it("× read as % or + (white text on a photo)", () => {
    const [candidate] = parseSizes("a 297% (196% - we")
    expect(candidate).toMatchObject({ w: 297, h: 196 })
    expect(candidate!.confidence).toBe(0.6)
    expect(best("60+120")).toBe("60x120")
  })

  it("drops a stray trailing digit (closing % read as 2) before trying millimetres", () => {
    const candidates = parseSizes("297% (1962")
    expect(candidates.map((c) => `${c.w}x${c.h}`)).toEqual(["297x196", "29.7x196.2"])
    expect(best("1200+2400")).toBe("120x240")
  })

  it("leaves words alone", () => {
    expect(normalizeOcrText("Cao 303 lot").text).toBe("cao 303 lot")
  })
})

describe("parseSizes — rejection and ranking", () => {
  it.each([["60-120"], ["0x0"], ["2x3"], ["9000x9000 mm"], ["Hotline 0912 345 678"], ["TD-000123"], [""]])(
    "%s → nothing",
    (text) => {
      expect(parseSizes(text)).toEqual([])
    }
  )

  it("returns every candidate, labelled ones first", () => {
    const candidates = parseSizes("Mẫu 60x120 · Cao 303. Rộng 346")
    expect(candidates.map((c) => `${c.w}x${c.h}`)).toEqual(["346x303", "60x120"])
  })

  it("scales confidence by the OCR confidence", () => {
    expect(parseSizes("120x240", { ocrConfidence: 50 })[0]!.confidence).toBe(0.45)
    expect(parseSizes("120 x 240 cm", { ocrConfidence: 50 })[0]!.confidence).toBe(0.5)
  })

  it("dedupes repeated sizes", () => {
    expect(parseSizes("120x240 / 120 x 240")).toHaveLength(1)
  })

  it("keeps the raw text for the tooltip", () => {
    expect(parseSizes("Cao 197*Rộng 303")[0]!.raw).toBe("cao 197*rộng 303")
  })
})
