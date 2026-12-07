"use server"

import { ForbiddenError, requireRole } from "@/lib/auth/session"
import { createShareSchema, expiresAtFor, type CreateShareResult } from "@/lib/shares/schema"
import { generateShareToken } from "@/lib/shares/token"
import { createClient } from "@/lib/supabase/server"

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
