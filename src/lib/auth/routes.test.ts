import { describe, expect, it } from "vitest"

import { isPublicPath, safeNextPath } from "@/lib/auth/routes"

describe("isPublicPath", () => {
  it.each([
    ["/login", true],
    ["/login/", true],
    ["/s/abc123", true],
    ["/s/", true],
    ["/", false],
    ["/loginx", false],
    ["/settings", false],
    ["/shares", false],
    ["/s", false],
    ["/upload", false],
  ])("%s -> %s", (path, expected) => {
    expect(isPublicPath(path)).toBe(expected)
  })
})

describe("safeNextPath", () => {
  it("keeps internal paths with query strings", () => {
    expect(safeNextPath("/upload")).toBe("/upload")
    expect(safeNextPath("/?colors=xam&tol=5")).toBe("/?colors=xam&tol=5")
  })

  it.each([undefined, null, "", "https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)"])(
    "falls back to home for %s",
    (value) => {
      expect(safeNextPath(value)).toBe("/")
    }
  )

  it("never redirects back to a public page", () => {
    expect(safeNextPath("/login")).toBe("/")
  })
})
