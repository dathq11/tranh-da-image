import "server-only"

import { redirect } from "next/navigation"
import { cache } from "react"

import { LOGIN_PATH } from "@/lib/auth/routes"
import { createClient } from "@/lib/supabase/server"
import { roleSchema, type Role, type SessionProfile } from "@/types/domain"

/** Current user + profile, memoised per request. Returns null when signed out. */
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createClient()
  // getClaims verifies the JWT signature (locally with asymmetric keys) instead of a round
  // trip to the Auth server on every page, as getUser does.
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
  const claims = claimsData?.claims
  if (claimsError || !claims?.sub) return null
  const userId = claims.sub

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle()

  if (error) {
    console.error("[auth] failed to load profile", error.code, error.message)
  }

  const role = roleSchema.safeParse(profile?.role)
  const email = typeof claims.email === "string" && claims.email ? claims.email : null

  return {
    id: userId,
    email,
    fullName: profile?.full_name ?? email?.split("@")[0] ?? "Người dùng",
    // A missing/unknown role falls back to the least-privileged one.
    role: role.success ? role.data : "staff",
  }
})

/** For pages and Server Actions: redirects to /login when there is no session. */
export async function requireUser(): Promise<SessionProfile> {
  const profile = await getSessionProfile()
  if (!profile) redirect(LOGIN_PATH)
  return profile
}

export class ForbiddenError extends Error {
  constructor() {
    super("Bạn không có quyền thực hiện thao tác này")
    this.name = "ForbiddenError"
  }
}

/** Session + role check required at the top of every Server Action (rule.md §8). */
export async function requireRole(...allowed: Role[]): Promise<SessionProfile> {
  const profile = await requireUser()
  if (!allowed.includes(profile.role)) throw new ForbiddenError()
  return profile
}
