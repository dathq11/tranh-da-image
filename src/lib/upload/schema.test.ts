import { describe, expect, it } from "vitest"

import { finalizeInputSchema, isStagingPathFor, reserveInputSchema, type FinalizeInput } from "@/lib/upload/schema"

const ID = "4f9b2c1e-8a7d-4c3b-9e2f-1a2b3c4d5e6f"
const valid: FinalizeInput = {
  imageId: ID,
  sourcePath: `2026/12/${ID}/source`,
  code: " td 000124 ",
  colors: ["xam", "trang"],
  paletteHex: ["#aabbcc"],
  sizeW: 120,
  sizeH: 240,
  sizeRaw: "120x240",
  stoneType: "marble",
  tags: ["bóng", "bóng", " vân mây "],
  postedAt: "2026-12-07",
  ocrStatus: "done",
  ocrText: "120x240",
  ocrConfidence: 0.88,
}

describe("reserveInputSchema", () => {
  it("accepts up to 200 images ≤ 25MB of the four formats", () => {
    expect(reserveInputSchema.safeParse({ files: [{ name: "a.HEIC", size: 1 }] }).success).toBe(true)
    expect(reserveInputSchema.safeParse({ files: [{ name: "a.gif", size: 1 }] }).success).toBe(false)
    expect(reserveInputSchema.safeParse({ files: [{ name: "a.jpg", size: 25 * 1024 * 1024 + 1 }] }).success).toBe(false)
    expect(reserveInputSchema.safeParse({ files: Array.from({ length: 201 }, () => ({ name: "a.jpg", size: 1 })) }).success).toBe(false)
    expect(reserveInputSchema.safeParse({ files: [] }).success).toBe(false)
  })
})

describe("finalizeInputSchema", () => {
  it("normalises the code and dedupes tags", () => {
    const parsed = finalizeInputSchema.parse(valid)
    expect(parsed.code).toBe("TD-000124")
    expect(parsed.tags).toEqual(["bóng", "vân mây"])
  })

  it("requires both sides or neither", () => {
    expect(finalizeInputSchema.safeParse({ ...valid, sizeW: null, sizeH: null }).success).toBe(true)
    expect(finalizeInputSchema.safeParse({ ...valid, sizeH: null }).success).toBe(false)
    expect(finalizeInputSchema.safeParse({ ...valid, sizeW: 1000 }).success).toBe(false)
  })

  it("only accepts the staging path of the same image", () => {
    expect(finalizeInputSchema.safeParse({ ...valid, sourcePath: `2026/12/${ID}/original.jpg` }).success).toBe(false)
    expect(finalizeInputSchema.safeParse({ ...valid, sourcePath: "../../etc/source" }).success).toBe(false)
    expect(isStagingPathFor(`2026/12/${ID}/source`, "other")).toBe(false)
  })

  it("rejects bad codes, slugs and colours", () => {
    expect(finalizeInputSchema.safeParse({ ...valid, code: "!" }).success).toBe(false)
    expect(finalizeInputSchema.safeParse({ ...valid, stoneType: "Marble Đá" }).success).toBe(false)
    expect(finalizeInputSchema.safeParse({ ...valid, paletteHex: ["red"] }).success).toBe(false)
  })
})
