import { describe, expect, it } from "vitest"

import { columnsFor, rowCount } from "@/lib/gallery/grid-layout"

describe("columnsFor", () => {
  it("fits as many minimum-width cells as possible on desktop", () => {
    // 1100px content, 12px gap: S=160 → 6, M=220 → 4, L=300 → 3
    expect(columnsFor(1100, "S", 12)).toBe(6)
    expect(columnsFor(1100, "M", 12)).toBe(4)
    expect(columnsFor(1100, "L", 12)).toBe(3)
  })

  it("keeps two columns on phones for S and M", () => {
    expect(columnsFor(328, "S", 12)).toBe(2)
    expect(columnsFor(328, "M", 12)).toBe(2)
  })

  it("allows one large column on phones for L", () => {
    expect(columnsFor(328, "L", 12)).toBe(1)
  })

  it("never returns zero", () => {
    expect(columnsFor(0, "M", 12)).toBe(1)
    expect(columnsFor(700, "L", 12)).toBe(2)
  })
})

describe("rowCount", () => {
  it("rounds partial rows up", () => {
    expect(rowCount(0, 4)).toBe(0)
    expect(rowCount(48, 5)).toBe(10)
    expect(rowCount(3, 0)).toBe(3)
  })
})
