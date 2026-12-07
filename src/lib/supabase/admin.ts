import "server-only"

import { createClient } from "@supabase/supabase-js"
import { z } from "zod"

import { getPublicEnv } from "@/lib/env"
import type { Database } from "@/types/database"

/**
 * Service-role client that BYPASSES RLS.
 * Only for server code that must act without a user session, e.g. the public
 * share page /s/[token] (which must return public fields only — rule.md §5).
 * Never import from a "use client" file; the `server-only` import enforces this.
 */
export function createAdminClient() {
  const env = getPublicEnv()
  const serviceRoleKey = z
    .string()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY is not set")
    .parse(process.env.SUPABASE_SERVICE_ROLE_KEY)

  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
