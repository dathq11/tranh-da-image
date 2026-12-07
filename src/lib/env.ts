import { z } from "zod"

// Public env is inlined at build time, so each key must be referenced literally.
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_FEATURE_AI_OCR: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  NEXT_PUBLIC_CODE_PREFIX: z
    .string()
    .regex(/^[A-Z]{1,6}$/)
    .default("TD"),
})

export type PublicEnv = z.infer<typeof publicEnvSchema>

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(source)
  if (!result.success) {
    throw new Error(
      `Invalid public environment variables: ${z.prettifyError(result.error)}. ` +
        "Copy .env.example to .env.local and fill in the Supabase values."
    )
  }
  return result.data
}

export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_FEATURE_AI_OCR: process.env.NEXT_PUBLIC_FEATURE_AI_OCR,
    NEXT_PUBLIC_CODE_PREFIX: process.env.NEXT_PUBLIC_CODE_PREFIX,
  })
}
