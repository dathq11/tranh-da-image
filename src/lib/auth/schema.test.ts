import { describe, expect, it } from "vitest"

import { signInSchema } from "@/lib/auth/schema"

describe("signInSchema", () => {
  it("normalises email", () => {
    const result = signInSchema.parse({ email: "  Lan@Cong-Ty.VN ", password: "secret1" })
    expect(result.email).toBe("lan@cong-ty.vn")
  })

  it("rejects an invalid email with a Vietnamese message", () => {
    const result = signInSchema.safeParse({ email: "lan", password: "secret1" })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe("Email không hợp lệ")
  })

  it("rejects short passwords", () => {
    const result = signInSchema.safeParse({ email: "lan@x.vn", password: "123" })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe("Mật khẩu tối thiểu 6 ký tự")
  })
})
