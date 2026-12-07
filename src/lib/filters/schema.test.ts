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
    expect(filterParsers.o.parse("xeo")).toBeNull()
    expect(filterParsers.tol.parse("3")).toBeNull()
    expect(filterParsers.wmin.parse("-5")).toBeNull()
    expect(filterParsers.wmin.parse("120")).toBe(120)
  })

  it("defaults: rotation on, tolerance exact, any color", () => {
    expect(filterParsers.rot.defaultValue).toBe(true)
    expect(filterParsers.tol.defaultValue).toBe(0)
    expect(filterParsers.cm.defaultValue).toBe("any")
  })
})

describe("filter groups", () => {
  it("counts only groups that change results", () => {
    expect(activeGroups(EMPTY_FILTERS)).toEqual([])
    expect(activeGroups({ ...EMPTY_FILTERS, cm: "all", tol: 5, rot: false })).toEqual([])
    expect(
      activeGroups({ ...EMPTY_FILTERS, q: "td", colors: ["xam"], wmin: 10, d: "7d", nosize: true })
    ).toEqual(["q", "colors", "range", "date", "nosize"])
  })

  it("clearing a group also resets its modifiers", () => {
    expect(clearGroupPatch("colors")).toEqual({ colors: null, cm: null })
    expect(clearGroupPatch("size")).toEqual({ kt: null, tol: null })
  })

  it("clear all keeps sort and rotation out of the patch", () => {
    const patch = clearAllPatch()
    expect(patch).not.toHaveProperty("rot")
    expect(Object.keys(patch)).toContain("tags")
  })
})
