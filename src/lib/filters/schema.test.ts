import { describe, expect, it } from "vitest"

import {
  EMPTY_FILTERS,
  activeGroups,
  clearAllPatch,
  clearGroupPatch,
  filterParsers,
  parseIsoDay,
  parseSizeTarget,
  serializeSizeTarget,
} from "@/lib/filters/schema"

describe("size target parser", () => {
  it("parses W×H in cm", () => {
    expect(parseSizeTarget("120x240")).toEqual({ w: 120, h: 240 })
    expect(parseSizeTarget("60.5X120")).toEqual({ w: 60.5, h: 120 })
  })

  it("rejects junk and out-of-range sides", () => {
    expect(parseSizeTarget("120")).toBeNull()
    expect(parseSizeTarget("1200x2400")).toBeNull()
    expect(parseSizeTarget("2x60")).toBeNull()
    expect(parseSizeTarget("abc")).toBeNull()
  })

  it("round-trips", () => {
    expect(serializeSizeTarget({ w: 60, h: 120 })).toBe("60x120")
  })
})

describe("parseIsoDay", () => {
  it("accepts real calendar days only", () => {
    expect(parseIsoDay("2026-02-28")).toBe("2026-02-28")
    expect(parseIsoDay("2026-02-30")).toBeNull()
    expect(parseIsoDay("07/12/2026")).toBeNull()
  })
})

describe("URL parsers", () => {
  it("ignore unknown literals and bad numbers", () => {
    expect(filterParsers.cm.parse("xeo")).toBeNull()
    expect(filterParsers.wmin.parse("abc")).toBeNull()
    expect(filterParsers.wmin.parse("9999")).toBeNull()
    expect(filterParsers.wmin.parse("120.5")).toBe(120.5)
  })

  it("defaults: any color", () => {
    expect(filterParsers.cm.defaultValue).toBe("any")
  })
})

describe("filter groups", () => {
  it("counts only groups that change results", () => {
    expect(activeGroups(EMPTY_FILTERS)).toEqual([])
    expect(activeGroups({ ...EMPTY_FILTERS, cm: "all" })).toEqual([])
    expect(
      activeGroups({ ...EMPTY_FILTERS, q: "td", colors: ["xam"], kt: [{ w: 60, h: 120 }], d: "7d", nosize: true, hmin: 200 })
    ).toEqual(["q", "colors", "size", "range", "date", "nosize"])
  })

  it("clearing a group also resets its modifiers", () => {
    expect(clearGroupPatch("colors")).toEqual({ colors: null, cm: null })
    expect(clearGroupPatch("size")).toEqual({ kt: null })
    expect(clearGroupPatch("range")).toEqual({ wmin: null, wmax: null, hmin: null, hmax: null })
  })

  it("clear all keeps sort out of the patch", () => {
    const patch = clearAllPatch()
    expect(patch).not.toHaveProperty("sort")
    expect(Object.keys(patch)).toContain("type")
  })
})
