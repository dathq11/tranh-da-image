import { describe, expect, it } from "vitest"

import { newRow, type ReviewRow } from "@/lib/upload/review-state"
import { summarize } from "@/lib/upload/summary"

const row = (patch: Partial<ReviewRow>): ReviewRow => ({ ...newRow(crypto.randomUUID(), "a.jpg", 1, "2026-12-08"), ...patch })
const ready = { analyzed: true, reservation: { imageId: "x", uploadUrl: "u", code: "TD-1" } } as Partial<ReviewRow>

describe("summarize", () => {
  it("counts each phase and averages save progress over the batch", () => {
    const s = summarize([
      row({ ...ready, phase: "saved" }),
      row({ ...ready, phase: "uploading", progress: 50 }),
      row({ ...ready, phase: "saving" }),
      row({ ...ready, phase: "error" }),
      row({ phase: "pending" }),
    ])
    expect(s).toMatchObject({ total: 5, saved: 1, busy: 2, failed: 1, reading: 1 })
    expect(s.percent).toBe(50) // (100 + 50 + 100) / 5
  })

  it("is empty for no rows", () => {
    expect(summarize([])).toMatchObject({ total: 0, percent: 0 })
  })
})
