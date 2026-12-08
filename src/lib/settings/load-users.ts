import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import { isLocked, sortUsers, type ManagedUser } from "@/lib/settings/users"
import { roleSchema } from "@/types/domain"

/** Every account with its profile, for the admin-only "Người dùng" section. Call after requireRole("admin"). */
export async function loadUsers(actorId: string): Promise<ManagedUser[]> {
  const admin = createAdminClient()
  const [usersResult, profilesResult] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("profiles").select("id, full_name, role"),
  ])
  if (usersResult.error) throw new Error(`Failed to list users: ${usersResult.error.code ?? "unknown"}`)
  if (profilesResult.error) throw new Error(`Failed to load profiles: ${profilesResult.error.code}`)

  const profiles = new Map(profilesResult.data.map((profile) => [profile.id, profile]))
  return sortUsers(
    usersResult.data.users.map((user) => {
      const profile = profiles.get(user.id)
      const email = user.email ?? ""
      const role = roleSchema.safeParse(profile?.role)
      return {
        id: user.id,
        email,
        fullName: profile?.full_name || email.split("@")[0] || "Người dùng",
        role: role.success ? role.data : "staff",
        locked: isLocked(user.banned_until),
        lastSignInAt: user.last_sign_in_at ?? null,
        isSelf: user.id === actorId,
      }
    })
  )
}
