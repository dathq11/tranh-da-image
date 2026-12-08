import { describe, expect, it } from "vitest"

import type { AnalysisResult } from "@/lib/upload/analyze-image"
import {
  parseTags,
  reviewReducer,
  rowProblems,
  savableRows,
  toFinalizeInput,
  type ReviewRow,
} from "@/lib/upload/review-state"

const reservation = (n: number) => ({
  imageId: `00000000-0000-4000-8000-00000000000${n}`,
  code: `TD-00000${n}`,
  sourcePath: `2026/12/00000000-0000-4000-8000-00000000000${n}/source`,
  uploadUrl: "https://example.test/signed",
})

const analysis: AnalysisResult = {
  paletteHex: ["#eeeeee"],
  colors: ["trang"],
  colorShares: { trang: 0.8 },
  candidates: [
    { w: 336, h: 268, raw: "Cao 268. Rông 336", confidence: 0.93, box: { x: 0, y: 0.8, w: 0.4, h: 0.1 } },
    { w: 300, h: 200, raw: "300x200", confidence: 0.5, box: { x: 0, y: 0, w: 0.1, h: 0.1 } },
  ],
  ocrStatus: "done",
  ocrText: "Cao 268. Rông 336",
  ocrConfidence: 0.93,
  decoded: true,
}

function setup(): ReviewRow[] {
  let rows = reviewReducer([], {
    type: "add",
    rows: [
      { key: "a", fileName: "a.jpg", fileSize: 10 },
      { key: "b", fileName: "b.jpg", fileSize: 10 },
    ],
    postedAt: "2026-12-07",
  })
  rows = reviewReducer(rows, { type: "reserved", keys: ["a", "b"], reservations: [reservation(1), reservation(2)] })
  return reviewReducer(rows, { type: "analyzed", key: "a", result: analysis })
}

describe("reviewReducer", () => {
  it("fills reserved codes and machine suggestions with the auto badge", () => {
    const [a, b] = setup()
    expect(a).toMatchObject({ code: "TD-000001", colors: ["trang"], sizeW: 336, sizeH: 268, sizeConfidence: 0.93 })
    expect(a!.auto).toEqual({ code: true, colors: true, size: true })
    expect(b!.analyzed).toBe(false)
  })

  it("drops the badge when the user edits, keeps it when picking another OCR candidate", () => {
    let rows = setup()
    rows = reviewReducer(rows, { type: "edit", key: "a", patch: { colors: ["xam"] } })
    expect(rows[0]!.auto.colors).toBe(false)
    rows = reviewReducer(rows, { type: "edit", key: "a", patch: { size: { w: 300, h: 200, raw: "300x200" } } })
    expect(rows[0]!.auto.size).toBe(true)
    expect(rows[0]!.sizeConfidence).toBe(0.5)
    rows = reviewReducer(rows, { type: "edit", key: "a", patch: { size: { w: 120, h: 240 } } })
    expect(rows[0]!.auto.size).toBe(false)
  })

  it("never overwrites what the user typed before the analysis finished", () => {
    let rows = reviewReducer([], { type: "add", rows: [{ key: "a", fileName: "a.jpg", fileSize: 1 }], postedAt: "2026-12-07" })
    rows = reviewReducer(rows, { type: "edit", key: "a", patch: { code: "MY-1", size: { w: 60, h: 120 } } })
    rows = reviewReducer(rows, { type: "reserved", keys: ["a"], reservations: [reservation(1)] })
    rows = reviewReducer(rows, { type: "analyzed", key: "a", result: analysis })
    expect(rows[0]).toMatchObject({ code: "MY-1", sizeW: 60, sizeH: 120, colors: ["trang"] })
  })

  it("applies a patch to selected, editable rows only", () => {
    let rows = setup()
    rows = reviewReducer(rows, { type: "select-all", selected: true })
    rows = reviewReducer(rows, { type: "phase", key: "b", phase: "uploading", progress: 10 })
    rows = reviewReducer(rows, { type: "apply-selected", patch: { stoneType: "marble", postedAt: "2026-12-01" } })
    expect(rows[0]).toMatchObject({ stoneType: "marble", postedAt: "2026-12-01" })
    expect(rows[1]!.stoneType).toBeNull()
  })

  it("maps a server field error inline and clears it on edit", () => {
    let rows = setup()
    rows = reviewReducer(rows, { type: "failed", key: "a", error: "Mã TD-000001 đã tồn tại", field: "code" })
    expect(rowProblems(rows[0]!, new Set()).code).toBe("Mã TD-000001 đã tồn tại")
    expect(savableRows(rows)).toHaveLength(0)
    rows = reviewReducer(rows, { type: "edit", key: "a", patch: { code: "TD-000099" } })
    expect(rows[0]!.fieldError).toBeNull()
    expect(rows[0]!.error).toBeNull()
    expect(savableRows(rows).map((r) => r.key)).toEqual(["a"])
  })
})

describe("validation helpers", () => {
  it("flags duplicate codes and half-filled sizes", () => {
    let rows = setup()
    rows = reviewReducer(rows, { type: "edit", key: "b", patch: { code: "td-000001", size: { w: 60, h: null } } })
    const dup = new Set(["TD-000001"])
    expect(rowProblems(rows[1]!, dup)).toEqual({ code: "Mã bị trùng trong danh sách", size: "Nhập đủ cả Rộng và Cao" })
  })

  it("builds the finalize payload", () => {
    const input = toFinalizeInput(setup()[0]!)
    expect(input).toMatchObject({ imageId: reservation(1).imageId, sizeW: 336, ocrStatus: "done", ocrConfidence: 0.93 })
  })

  it("parses comma separated tags", () => {
    expect(parseTags("vân mây, bóng ,  vân  mây;;")).toEqual(["vân mây", "bóng"])
  })
})
