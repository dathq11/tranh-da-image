import { describe, expect, it } from "vitest"

import { createShareSchema, expiresAtFor, sharePath, shareStatus, shareTokenSchema } from "@/lib/shares/schema"

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`

describe("createShareSchema", () => {
  const valid = { imageIds: [id(1), id(2)], title: "  Mẫu cho chị Lan ", expiry: "30", allowDownload: true }

  it("accepts a normal request and trims the title", () => {
    const parsed = createShareSchema.parse(valid)
    expect(parsed.title).toBe("Mẫu cho chị Lan")
  })

  it("turns an empty title into null", () => {
    expect(createShareSchema.parse({ ...valid, title: "   " }).title).toBeNull()
  })

  it.each([
    ["no images", { imageIds: [] }],
    ["duplicate ids", { imageIds: [id(1), id(1)] }],
    ["bad id", { imageIds: ["1; drop table"] }],
    ["too many images", { imageIds: Array.from({ length: 201 }, (_, i) => id(i)) }],
    ["unknown expiry", { expiry: "90" }],
    ["long title", { title: "x".repeat(121) }],
  ])("rejects %s", (_, patch) => {
    expect(createShareSchema.safeParse({ ...valid, ...patch }).success).toBe(false)
  })
})

describe("expiresAtFor", () => {
  const now = new Date("2026-12-07T03:00:00.000Z")
  it("adds whole days", () => {
    expect(expiresAtFor("7", now)).toBe("2026-12-14T03:00:00.000Z")
    expect(expiresAtFor("30", now)).toBe("2027-01-06T03:00:00.000Z")
  })
  it("returns null when the link never expires", () => {
    expect(expiresAtFor("never", now)).toBeNull()
  })
})

it("builds the public path", () => {
  expect(sharePath("abc")).toBe("/s/abc")
})

describe("shareStatus", () => {
  const now = new Date("2026-12-08T00:00:00Z")
  it("handles never, active and expired links", () => {
    expect(shareStatus(null, now)).toEqual({ kind: "never" })
    expect(shareStatus("2026-12-15T00:00:00Z", now)).toEqual({ kind: "active", daysLeft: 7 })
    expect(shareStatus("2026-12-08T01:00:00Z", now)).toEqual({ kind: "active", daysLeft: 1 })
    expect(shareStatus("2026-12-08T00:00:00Z", now)).toEqual({ kind: "expired" })
    expect(shareStatus("not a date", now)).toEqual({ kind: "expired" })
  })
})

describe("shareTokenSchema", () => {
  it("accepts generated tokens only", () => {
    expect(shareTokenSchema.safeParse("7wkCLlIaPYugdtMv2_-abc").success).toBe(true)
    expect(shareTokenSchema.safeParse("short").success).toBe(false)
    expect(shareTokenSchema.safeParse("../../etc/passwd-aaaaaaaaaaaa").success).toBe(false)
  })
})
