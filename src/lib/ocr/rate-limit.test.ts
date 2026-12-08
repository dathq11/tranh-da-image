import { describe, expect, it } from "vitest"

import { createRateLimiter } from "@/lib/ocr/rate-limit"

describe("createRateLimiter", () => {
  it("allows up to the limit per window, per user", () => {
    let t = 0
    const allow = createRateLimiter(2, 1000, () => t)
    expect(allow("a")).toBe(true)
    expect(allow("a")).toBe(true)
    expect(allow("a")).toBe(false)
    expect(allow("b")).toBe(true)
    t = 1000
    expect(allow("a")).toBe(true)
  })
})
