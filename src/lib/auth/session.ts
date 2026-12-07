import "server-only"

import { redirect } from "next/navigation"
import { cache } from "react"

import { LOGIN_PATH } from "@/lib/auth/routes"
import { createClient } from "@/lib/supabase/server"
import { roleSchema, type Role, type SessionProfile } from "@/types/domain"

/** Current user + profile, memoised per request. Returns null when signed out. */
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createClient()
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) return null

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userData.user.id)
    .maybeSingle()

  if (error) {
    console.error("[auth] failed to load profile", error.code, error.message)
  }

  const role = roleSchema.safeParse(profile?.role)
  const email = userData.user.email ?? null

  return {
    id: userData.user.id,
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
