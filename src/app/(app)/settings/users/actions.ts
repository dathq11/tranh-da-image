"use server"

import { revalidatePath } from "next/cache"

import { ForbiddenError, requireRole } from "@/lib/auth/session"
import {
  LOCK_DURATION,
  createUserSchema,
  resetPasswordSchema,
  selfChangeError,
  setLockedSchema,
  updateUserSchema,
  type UserField,
  type UserResult,
} from "@/lib/settings/users"
import { createAdminClient } from "@/lib/supabase/admin"
import type { SessionProfile } from "@/types/domain"

/**
 * Admin-only (CLAUDE.md §2). Auth users can only be created, locked or given a new password with
 * the service role, so the role check here is the gate; the key never leaves the server.
 */
async function guard(): Promise<{ actor: SessionProfile } | { denied: UserResult }> {
  try {
    return { actor: await requireRole("admin") }
  } catch (error) {
    if (error instanceof ForbiddenError) return { denied: { ok: false, error: error.message } }
    throw error
  }
}

function invalid(issues: { message: string; path: PropertyKey[] }[]): UserResult {
  const issue = issues[0]
  const field = issue?.path[0]
  const known: UserField[] = ["email", "fullName", "password", "role"]
  return {
    ok: false,
    error: issue?.message ?? "Dữ liệu không hợp lệ",
    field: known.includes(field as UserField) ? (field as UserField) : undefined,
  }
}

const failed = (action: string, code: string | undefined): UserResult => {
  console.error(`[users] ${action} failed`, code ?? "unknown")
  return { ok: false, error: "Không lưu được. Vui lòng thử lại." }
}

function done(): UserResult {
  // Names show up as "Người đăng" across the library.
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function createUser(input: unknown): Promise<UserResult> {
  const gate = await guard()
  if ("denied" in gate) return gate.denied
  const parsed = createUserSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  const { email, fullName, password, role } = parsed.data

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })
  if (error || !data.user) {
    if (error?.code === "email_exists" || /already/i.test(error?.message ?? "")) {
      return { ok: false, error: "Email này đã có tài khoản", field: "email" }
    }
    if (error?.code === "weak_password") return { ok: false, error: "Mật khẩu quá yếu", field: "password" }
    return failed("create", error?.code)
  }

  // The on_auth_user_created trigger made a staff profile; set the name and chosen role.
  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ id: data.user.id, full_name: fullName, role })
  if (profileError) return failed("create profile", profileError.code)
  return done()
}

export async function updateUser(input: unknown): Promise<UserResult> {
  const gate = await guard()
  if ("denied" in gate) return gate.denied
  const parsed = updateUserSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  const { id, fullName, role } = parsed.data

  const selfError = selfChangeError(gate.actor.id, id, { role })
  if (selfError) return { ok: false, error: selfError, field: "role" }

  const { error } = await createAdminClient().from("profiles").update({ full_name: fullName, role }).eq("id", id)
  if (error) return failed("update", error.code)
  return done()
}

export async function resetPassword(input: unknown): Promise<UserResult> {
  const gate = await guard()
  if ("denied" in gate) return gate.denied
  const parsed = resetPasswordSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)

  const { error } = await createAdminClient().auth.admin.updateUserById(parsed.data.id, {
    password: parsed.data.password,
  })
  if (error) {
    if (error.code === "weak_password") return { ok: false, error: "Mật khẩu quá yếu", field: "password" }
    return failed("reset password", error.code)
  }
  return { ok: true }
}

export async function setUserLocked(input: unknown): Promise<UserResult> {
  const gate = await guard()
  if ("denied" in gate) return gate.denied
  const parsed = setLockedSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  const { id, locked } = parsed.data

  const selfError = selfChangeError(gate.actor.id, id, { locked })
  if (selfError) return { ok: false, error: selfError }

  // A banned user cannot refresh their session; the current access token lapses within its lifetime.
  const { error } = await createAdminClient().auth.admin.updateUserById(id, {
    ban_duration: locked ? LOCK_DURATION : "none",
  })
  if (error) return failed(locked ? "lock" : "unlock", error.code)
  return done()
}
