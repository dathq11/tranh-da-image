import { describe, expect, it } from "vitest"

import { isNavActive } from "@/components/layout/nav-items"
import { initialsOf, searchHref } from "@/components/layout/helpers"

describe("isNavActive", () => {
  it("treats image detail pages as part of the library", () => {
    expect(isNavActive("/", "/")).toBe(true)
    expect(isNavActive("/images/TD-000123", "/")).toBe(true)
    expect(isNavActive("/upload", "/")).toBe(false)
  })

  it("matches nested routes but not prefixes of other words", () => {
    expect(isNavActive("/settings/colors", "/settings")).toBe(true)
    expect(isNavActive("/shares", "/shares")).toBe(true)
    expect(isNavActive("/sharesx", "/shares")).toBe(false)
  })
})

describe("searchHref", () => {
  it("encodes the query", () => {
    expect(searchHref(" TD-12 ")).toBe("/?q=TD-12")
    expect(searchHref("vân mây")).toBe("/?q=v%C3%A2n%20m%C3%A2y")
  })

  it("returns the library for an empty query", () => {
    expect(searchHref("   ")).toBe("/")
  })
})

describe("initialsOf", () => {
  it.each([
    ["Nguyễn Thị Lan", "NL"],
    ["lan", "L"],
    ["", "?"],
    ["  Minh  ", "M"],
  ])("%s -> %s", (name, expected) => {
    expect(initialsOf(name)).toBe(expected)
  })
})
