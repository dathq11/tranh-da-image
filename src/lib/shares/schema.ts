import { z } from "zod"

import { MAX_SELECTION } from "@/lib/selection/selection"
import { uuidSchema } from "@/lib/upload/schema"

/** design.md §8 "Hạn dùng": 7 days, 30 days (default) or never. */
export const SHARE_EXPIRY_OPTIONS = ["7", "30", "never"] as const
export type ShareExpiry = (typeof SHARE_EXPIRY_OPTIONS)[number]
export const DEFAULT_SHARE_EXPIRY: ShareExpiry = "30"
export const SHARE_TITLE_MAX = 120

export const createShareSchema = z.object({
  imageIds: z
    .array(uuidSchema)
    .min(1, "Chọn ít nhất 1 ảnh")
    .max(MAX_SELECTION, `Mỗi link tối đa ${MAX_SELECTION} ảnh`)
    .refine((ids) => new Set(ids).size === ids.length, "Danh sách ảnh bị trùng"),
  title: z
    .string()
    .trim()
    .max(SHARE_TITLE_MAX, `Tiêu đề tối đa ${SHARE_TITLE_MAX} ký tự`)
    .transform((title) => (title === "" ? null : title)),
  expiry: z.enum(SHARE_EXPIRY_OPTIONS),
  allowDownload: z.boolean(),
})

export type CreateShareInput = z.input<typeof createShareSchema>

export type CreateShareResult =
  | { ok: true; token: string; expiresAt: string | null }
  | { ok: false; error: string }

/** Expiry timestamp for a new link, or null for "Không hết hạn". */
export function expiresAtFor(expiry: ShareExpiry, now: Date): string | null {
  if (expiry === "never") return null
  return new Date(now.getTime() + Number(expiry) * 24 * 60 * 60 * 1000).toISOString()
}

/** Suggested title in the dialog (design.md §8: "Mẫu đá gửi anh/chị …"). */
export function suggestShareTitle(count: number): string {
  return `Mẫu đá gửi anh/chị (${count} ảnh)`
}

export function sharePath(token: string): string {
  return `/s/${token}`
}

/** 16 random bytes in base64url are 22 chars; accept a little more for future tokens. */
export const shareTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{22,64}$/)

export type ShareStatus = { kind: "never" } | { kind: "active"; daysLeft: number } | { kind: "expired" }

/** Link state for the share list and the public page. */
export function shareStatus(expiresAt: string | null, now: Date): ShareStatus {
  if (expiresAt === null) return { kind: "never" }
  const remaining = new Date(expiresAt).getTime() - now.getTime()
  if (!(remaining > 0)) return { kind: "expired" }
  return { kind: "active", daysLeft: Math.ceil(remaining / (24 * 60 * 60 * 1000)) }
}

export function isShareOpen(expiresAt: string | null, now: Date): boolean {
  return shareStatus(expiresAt, now).kind !== "expired"
}

/** Expiry choices on the share list: extend from now, or remove the limit. */
export const extendShareSchema = z.object({ id: uuidSchema, expiry: z.enum(SHARE_EXPIRY_OPTIONS) })
export const shareIdSchema = uuidSchema
export const shareDownloadSchema = z.object({ id: uuidSchema, allowDownload: z.boolean() })

export type ShareActionResult = { ok: true } | { ok: false; error: string }
