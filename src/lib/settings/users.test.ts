import { describe, expect, it } from "vitest"

import {
  createUserSchema,
  isLocked,
  selfChangeError,
  sortUsers,
  updateUserSchema,
  type ManagedUser,
} from "@/lib/settings/users"

const user = (patch: Partial<ManagedUser>): ManagedUser => ({
  id: "u",
  email: "a@b.vn",
  fullName: "A",
  role: "staff",
  locked: false,
  lastSignInAt: null,
  isSelf: false,
  ...patch,
})

describe("createUserSchema", () => {
  it("normalises email and trims the name", () => {
    const parsed = createUserSchema.parse({ email: " An@CongTy.VN ", fullName: "  An  ", password: "abcdefgh", role: "staff" })
    expect([parsed.email, parsed.fullName]).toEqual(["an@congty.vn", "An"])
  })

  it("rejects short passwords, bad emails and unknown roles", () => {
    const base = { email: "a@b.vn", fullName: "A", password: "abcdefgh", role: "staff" }
    expect(createUserSchema.safeParse({ ...base, password: "1234567" }).error?.issues[0]?.path).toEqual(["password"])
    expect(createUserSchema.safeParse({ ...base, email: "abc" }).error?.issues[0]?.path).toEqual(["email"])
    expect(createUserSchema.safeParse({ ...base, role: "owner" }).success).toBe(false)
  })

  it("update needs a user id", () => {
    expect(updateUserSchema.safeParse({ id: "x", fullName: "A", role: "admin" }).success).toBe(false)
  })
})

describe("selfChangeError", () => {
  it("stops an admin demoting or locking themselves", () => {
    expect(selfChangeError("me", "me", { role: "staff" })).toMatch(/quyền quản trị/)
    expect(selfChangeError("me", "me", { locked: true })).toMatch(/khoá/)
    expect(selfChangeError("me", "me", { role: "admin" })).toBeNull()
  })

  it("allows the same change on someone else", () => {
    expect(selfChangeError("me", "other", { role: "staff", locked: true })).toBeNull()
  })
})

describe("isLocked", () => {
  const now = Date.parse("2026-12-08T00:00:00Z")
  it("is locked only while the ban lasts", () => {
    expect(isLocked("2126-01-01T00:00:00Z", now)).toBe(true)
    expect(isLocked("2026-01-01T00:00:00Z", now)).toBe(false)
    expect(isLocked(null, now)).toBe(false)
  })
})

describe("sortUsers", () => {
  it("puts active admins first, locked users last, then by name", () => {
    const sorted = sortUsers([
      user({ id: "1", fullName: "Bình" }),
      user({ id: "2", fullName: "An", locked: true, role: "admin" }),
      user({ id: "3", fullName: "Cường", role: "admin" }),
      user({ id: "4", fullName: "Ánh" }),
    ])
    expect(sorted.map((u) => u.id)).toEqual(["3", "4", "1", "2"])
  })
})
