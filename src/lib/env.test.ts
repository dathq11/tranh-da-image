import { describe, expect, it } from "vitest"

import { parsePublicEnv } from "@/lib/env"

const base = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
}

describe("parsePublicEnv", () => {
  it("applies defaults", () => {
    const env = parsePublicEnv(base)
    expect(env.NEXT_PUBLIC_FEATURE_AI_OCR).toBe(false)
    expect(env.NEXT_PUBLIC_CODE_PREFIX).toBe("TD")
  })

  it("parses the AI OCR flag", () => {
    expect(parsePublicEnv({ ...base, NEXT_PUBLIC_FEATURE_AI_OCR: "true" }).NEXT_PUBLIC_FEATURE_AI_OCR).toBe(true)
  })

  it("throws a helpful error when Supabase is not configured", () => {
    expect(() => parsePublicEnv({})).toThrow(/\.env\.local/)
  })

  it("rejects an invalid code prefix", () => {
    expect(() => parsePublicEnv({ ...base, NEXT_PUBLIC_CODE_PREFIX: "td-1" })).toThrow()
  })
})
