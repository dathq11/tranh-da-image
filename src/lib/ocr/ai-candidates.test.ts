import { describe, expect, it } from "vitest"

import { aiCandidates } from "@/lib/ocr/ai-candidates"

describe("aiCandidates", () => {
  it("parses the printed label with the shared rules (Cao first → Rộng × Cao)", () => {
    const [best] = aiCandidates({ sizeText: "Cao 303. Rộng 346", widthCm: 346, heightCm: 303 })
    expect(best).toMatchObject({ w: 346, h: 303, raw: "Cao 303. Rộng 346" })
  })

  it("prefers the parsed text over the model's own numbers", () => {
    const [best] = aiCandidates({ sizeText: "Cao 197*Rộng 303", widthCm: 197, heightCm: 303 })
    expect(best).toMatchObject({ w: 303, h: 197 })
  })

  it("converts millimetres in the text", () => {
    const [best] = aiCandidates({ sizeText: "1200x2400mm", widthCm: null, heightCm: null })
    expect(best).toMatchObject({ w: 120, h: 240 })
  })

  it("falls back to the model's numbers when the text does not parse", () => {
    const [best] = aiCandidates({ sizeText: "Kích thước tấm lớn", widthCm: 320.04, heightCm: 160 })
    expect(best).toMatchObject({ w: 320, h: 160, raw: "Kích thước tấm lớn" })
  })

  it("returns nothing when no size is printed", () => {
    expect(aiCandidates({ sizeText: "", widthCm: null, heightCm: null })).toEqual([])
  })

  it("drops sizes outside 5–500 cm", () => {
    expect(aiCandidates({ sizeText: "", widthCm: 2, heightCm: 900 })).toEqual([])
  })
})
