"use server"

import { ForbiddenError, requireRole } from "@/lib/auth/session"
import {
  createShareSchema,
  expiresAtFor,
  extendShareSchema,
  shareDownloadSchema,
  shareIdSchema,
  type CreateShareResult,
  type ShareActionResult,
} from "@/lib/shares/schema"
import { generateShareToken } from "@/lib/shares/token"
import { createClient } from "@/lib/supabase/server"
import type { TablesUpdate } from "@/types/database"

/** Create a customer share link for the selected photos (CLAUDE.md §6.6–7, rule.md §5 shares). */
export async function createShare(input: unknown): Promise<CreateShareResult> {
  try {
    await requireRole("admin", "staff")
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
  const parsed = createShareSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }
  const { imageIds, title, expiry, allowDownload } = parsed.data

  const supabase = await createClient()
  // Only live images can be shared: a deleted photo must not reappear on a customer page.
  const { data: live, error: lookupError } = await supabase
    .from("images")
    .select("id")
    .in("id", imageIds)
    .is("deleted_at", null)
  if (lookupError) {
    console.error("[shares] image lookup failed", lookupError.code)
    return { ok: false, error: "Không tạo được link. Vui lòng thử lại." }
  }
  const liveIds = new Set(live.map((row) => row.id))
  const missing = imageIds.length - liveIds.size
  if (missing > 0) return { ok: false, error: `${missing} ảnh đã bị xoá — bỏ chọn rồi thử lại` }

  const expiresAt = expiresAtFor(expiry, new Date())
  const token = generateShareToken()
  const { error } = await supabase.from("shares").insert({
    token,
    title,
    // Keep the order the staff member picked; the customer page shows them in this order.
    image_ids: imageIds,
    allow_download: allowDownload,
    expires_at: expiresAt,
  })
  if (error) {
    console.error("[shares] insert failed", error.code)
    return { ok: false, error: "Không tạo được link. Vui lòng thử lại." }
  }
  return { ok: true, token, expiresAt }
}

/** Updates one of the caller's links (RLS: own links, admin all); not found = not allowed. */
async function updateShare(id: string, patch: TablesUpdate<"shares">, action: string): Promise<ShareActionResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("shares").update(patch).eq("id", id).select("id").maybeSingle()
  if (error) {
    console.error(`[shares] ${action} failed`, error.code)
    return { ok: false, error: "Không lưu được. Vui lòng thử lại." }
  }
  if (!data) return { ok: false, error: "Không tìm thấy link hoặc bạn không có quyền sửa link này" }
  return { ok: true }
}

async function guard(): Promise<ShareActionResult | null> {
  try {
    await requireRole("admin", "staff")
    return null
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
}

/** "Thu hồi": the link stops working immediately; it can be re-opened with "Gia hạn". */
export async function revokeShare(input: unknown): Promise<ShareActionResult> {
  const denied = await guard()
  if (denied) return denied
  const id = shareIdSchema.safeParse(input)
  if (!id.success) return { ok: false, error: "Link không hợp lệ" }
  return updateShare(id.data, { expires_at: new Date().toISOString() }, "revoke")
}

/** "Gia hạn": 7 or 30 days from now, or no expiry. */
export async function extendShare(input: unknown): Promise<ShareActionResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = extendShareSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ" }
  return updateShare(parsed.data.id, { expires_at: expiresAtFor(parsed.data.expiry, new Date()) }, "extend")
}

export async function setShareDownload(input: unknown): Promise<ShareActionResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = shareDownloadSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ" }
  return updateShare(parsed.data.id, { allow_download: parsed.data.allowDownload }, "download toggle")
}
