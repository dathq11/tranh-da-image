import { describe, expect, it } from "vitest"

import {
  formatCount,
  formatOrientation,
  formatPostedAt,
  formatSize,
  imageAlt,
} from "@/lib/gallery/format"

describe("formatSize", () => {
  it("formats W × H in cm with Vietnamese decimals", () => {
    expect(formatSize(120, 240)).toBe("120 × 240 cm")
    expect(formatSize(60.5, 120)).toBe("60,5 × 120 cm")
  })

  it("returns null when a side is unknown", () => {
    expect(formatSize(null, 240)).toBeNull()
    expect(formatSize(120, null)).toBeNull()
  })
})

describe("formatOrientation", () => {
  it.each([
    ["ngang", "Ngang"],
    ["doc", "Dọc"],
    ["vuong", "Vuông"],
    ["other", null],
    [null, null],
  ])("%s -> %s", (value, expected) => {
    expect(formatOrientation(value)).toBe(expected)
  })
})

describe("formatPostedAt", () => {
  it("formats dd/MM/yyyy without timezone shifts", () => {
    expect(formatPostedAt("2026-12-07")).toBe("07/12/2026")
    expect(formatPostedAt("2026-01-01")).toBe("01/01/2026")
  })

  it("leaves unexpected input untouched", () => {
    expect(formatPostedAt("hôm nay")).toBe("hôm nay")
  })
})

describe("formatCount", () => {
  it("uses dot thousands separators", () => {
    expect(formatCount(1248)).toBe("1.248")
  })
})

describe("imageAlt", () => {
  it("joins code, colours and size", () => {
    expect(imageAlt("TD-000123", ["Xám", "Trắng"], "120 × 240 cm")).toBe(
      "TD-000123 – Xám, Trắng – 120 × 240 cm"
    )
  })

  it("skips missing parts", () => {
    expect(imageAlt("TD-000123", [], null)).toBe("TD-000123")
  })
})
