import { z } from "zod"

import { roleSchema, type Role } from "@/types/domain"

/**
 * User management on /settings (CLAUDE.md §2: admin manages users). Public sign-up is off, so this
 * is the only way accounts are created. Users are locked, never deleted: their images keep
 * `created_by`, and a lock is reversible.
 */

export const ROLE_LABELS: Record<Role, string> = { admin: "Quản trị", staff: "Nhân viên" }

export const PASSWORD_MIN = 8

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự`)
  .max(72, "Mật khẩu tối đa 72 ký tự")

/** Any 8-4-4-4-12 id: auth user ids are not always RFC 4122 v4 (seeded or imported accounts). */
const userIdSchema = z.guid()

const fullNameSchema = z.string().trim().min(1, "Nhập họ tên").max(60, "Họ tên tối đa 60 ký tự")

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ").max(254),
  fullName: fullNameSchema,
  password: passwordSchema,
  role: roleSchema,
})
export type CreateUserValues = z.infer<typeof createUserSchema>

export const updateUserSchema = z.object({ id: userIdSchema, fullName: fullNameSchema, role: roleSchema })
export type UpdateUserValues = z.infer<typeof updateUserSchema>

export const resetPasswordSchema = z.object({ id: userIdSchema, password: passwordSchema })

export const setLockedSchema = z.object({ id: userIdSchema, locked: z.boolean() })

export type UserField = "email" | "fullName" | "password" | "role"
export type UserResult = { ok: true } | { ok: false; error: string; field?: UserField }

export type ManagedUser = {
  id: string
  email: string
  fullName: string
  role: Role
  locked: boolean
  lastSignInAt: string | null
  isSelf: boolean
}

/** Supabase has no "lock" flag: a ban far in the future is a lock, "none" lifts it. */
export const LOCK_DURATION = "876000h"

export function isLocked(bannedUntil: string | null | undefined, now = Date.now()): boolean {
  return Boolean(bannedUntil) && new Date(bannedUntil as string).getTime() > now
}

/**
 * An admin may not demote or lock themselves: that is how a company ends up with no admin.
 * Another admin can do it for them.
 */
export function selfChangeError(
  actorId: string,
  targetId: string,
  change: { role?: Role; locked?: boolean }
): string | null {
  if (actorId !== targetId) return null
  if (change.role && change.role !== "admin") return "Không thể tự bỏ quyền quản trị của chính mình"
  if (change.locked) return "Không thể tự khoá tài khoản của chính mình"
  return null
}

/** Active before locked, admins before staff, then by name (Vietnamese collation). */
export function sortUsers(users: ManagedUser[]): ManagedUser[] {
  return [...users].sort(
    (a, b) =>
      Number(a.locked) - Number(b.locked) ||
      (a.role === b.role ? 0 : a.role === "admin" ? -1 : 1) ||
      a.fullName.localeCompare(b.fullName, "vi")
  )
}
