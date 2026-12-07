import { describe, expect, it } from "vitest"

import { codePrefix, findDuplicateCodes, formatCode, isValidCode, normalizeCode } from "@/lib/code/generate-code"

describe("image codes", () => {
  it("formats with six digits", () => {
    expect(formatCode("TD", 124)).toBe("TD-000124")
    expect(formatCode("TD", 1234567)).toBe("TD-1234567")
  })

  it.each([
    [" td 000124 ", "TD-000124"],
    ["td_12", "TD-12"],
    ["Đá-01", "DA-01"],
    ["TD--12", "TD-12"],
    ["td/12#", "TD12"],
  ])("normalises %j → %s", (input, expected) => {
    expect(normalizeCode(input)).toBe(expected)
  })

  it("validates", () => {
    expect(isValidCode("TD-000124")).toBe(true)
    expect(isValidCode("-TD")).toBe(false)
    expect(isValidCode("T")).toBe(false)
    expect(isValidCode("A".repeat(33))).toBe(false)
  })

  it("finds duplicates after normalisation", () => {
    expect([...findDuplicateCodes(["TD-1", "td 1", "TD-2"])]).toEqual(["TD-1"])
  })

  it("reads the prefix from env with a safe fallback", () => {
    expect(codePrefix("da")).toBe("DA")
    expect(codePrefix("")).toBe("TD")
    expect(codePrefix("bad prefix!!")).toBe("TD")
  })
})
