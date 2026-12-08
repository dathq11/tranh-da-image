import { describe, expect, it } from "vitest"

import { buildCsp, createNonce } from "@/lib/security/csp"

describe("buildCsp", () => {
  const csp = buildCsp({ nonce: "abc123==", supabaseUrl: "https://xyz.supabase.co/", isDev: false })
  const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src")) ?? ""

  it("allows inline scripts only with the nonce", () => {
    expect(scriptSrc).toContain("'nonce-abc123=='")
    expect(scriptSrc).not.toContain("'unsafe-inline'")
    expect(scriptSrc).not.toContain("'unsafe-eval'")
  })

  it("allows Supabase and the OCR CDN", () => {
    expect(csp).toContain("connect-src 'self' https://cdn.jsdelivr.net https://xyz.supabase.co wss://xyz.supabase.co")
    expect(csp).toContain("img-src 'self' data: blob: https://xyz.supabase.co")
  })

  it("adds unsafe-eval only in development", () => {
    expect(buildCsp({ nonce: "n", isDev: true })).toContain("'unsafe-eval'")
  })
})

describe("createNonce", () => {
  it("is random base64 of 16 bytes", () => {
    const a = createNonce()
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(createNonce()).not.toBe(a)
  })
})
