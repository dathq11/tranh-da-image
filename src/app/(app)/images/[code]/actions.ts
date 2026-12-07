"use server"

import { ForbiddenError, requireRole } from "@/lib/auth/session"
import { todayInVietnam } from "@/lib/date/vietnam"
import { imageEditSchema, type UpdateImageResult } from "@/lib/images/edit-schema"
import { uuidSchema } from "@/lib/upload/schema"
import { createClient } from "@/lib/supabase/server"

const EDITORS = ["admin", "staff"] as const

/** Edit an image's details (staff and admin; rule.md §5 images_update). */
export async function updateImage(input: unknown): Promise<UpdateImageResult> {
  try {
    await requireRole(...EDITORS)
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
  const parsed = imageEditSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }
  const data = parsed.data
  if (data.postedAt > todayInVietnam(new Date())) {
    return { ok: false, error: "Ngày đăng không được ở tương lai", field: "postedAt" }
  }

  const supabase = await createClient()
  if (data.colors.length > 0) {
    const known = await supabase.from("colors").select("slug").in("slug", data.colors)
    if (known.error || known.data.length !== new Set(data.colors).size) {
      return { ok: false, error: "Có màu không thuộc bảng màu chuẩn", field: "colors" }
    }
  }

  const { data: updated, error } = await supabase
    .from("images")
    .update({
      code: data.code,
      title: data.title,
      colors: data.colors,
      size_w_cm: data.sizeW,
      size_h_cm: data.sizeH,
      stone_type: data.stoneType,
      tags: data.tags,
      note: data.note,
      posted_at: data.postedAt,
    })
    .eq("id", data.id)
    .is("deleted_at", null)
    .select("code")
    .maybeSingle()

  if (error) {
    if (error.code === "23505") return { ok: false, error: `Mã ${data.code} đã tồn tại`, field: "code" }
    if (error.code === "23503") return { ok: false, error: "Loại đá không tồn tại", field: "stoneType" }
    console.error("[images] update failed", error.code)
    return { ok: false, error: "Không lưu được thay đổi. Vui lòng thử lại." }
  }
  if (!updated) return { ok: false, error: "Ảnh không còn tồn tại hoặc đã bị xoá" }
  return { ok: true, code: updated.code }
}

export type DeleteImageResult = { ok: true } | { ok: false; error: string }

/** Soft delete (rule.md §5): staff only their own photos, admin any. */
export async function softDeleteImage(id: unknown): Promise<DeleteImageResult> {
  try {
    await requireRole(...EDITORS)
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
  const parsed = uuidSchema.safeParse(id)
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ" }

  // Ownership (staff) / admin is checked inside the SQL function.
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("soft_delete_image", { p_id: parsed.data })
  if (error) {
    console.error("[images] soft delete failed", error.code)
    return { ok: false, error: "Không xoá được ảnh. Vui lòng thử lại." }
  }
  if (!data) return { ok: false, error: "Bạn chỉ xoá được ảnh do mình tải lên" }
  return { ok: true }
}
