"use server"

import { randomUUID } from "node:crypto"

import { ForbiddenError, requireRole } from "@/lib/auth/session"
import { codePrefix } from "@/lib/code/generate-code"
import { todayInVietnam } from "@/lib/date/vietnam"
import { IMAGE_BUCKET } from "@/lib/supabase/storage"
import { ImageDecodeError, processImage } from "@/lib/image/process"
import { MAX_FILE_BYTES, SNIFF_BYTES, sniffImageType } from "@/lib/image/sniff"
import { createClient } from "@/lib/supabase/server"
import {
  finalizeInputSchema,
  reserveInputSchema,
  stagingPath,
  type FinalizeResult,
  type Reservation,
} from "@/lib/upload/schema"

type ReserveResult = { ok: true; items: Reservation[] } | { ok: false; error: string }

const UPLOADERS = ["admin", "staff"] as const
/** Seconds browsers and the Storage CDN may keep an image: its path never gets new content. */
const IMMUTABLE_CACHE_SECONDS = "31536000"

/**
 * Step 1: reserve an id, a code and a signed upload URL per file. The browser then
 * uploads straight to Storage, so large photos never pass through this server.
 */
export async function reserveUploads(input: unknown): Promise<ReserveResult> {
  try {
    await requireRole(...UPLOADERS)
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
  const parsed = reserveInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }

  const supabase = await createClient()
  const [yyyy = "", mm = ""] = todayInVietnam(new Date()).split("-")
  const prefix = codePrefix()

  try {
    const items = await Promise.all(
      parsed.data.files.map(async (): Promise<Reservation> => {
        const imageId = randomUUID()
        const sourcePath = stagingPath(yyyy, mm, imageId)
        const [code, signed] = await Promise.all([
          supabase.rpc("next_image_code", { prefix }),
          supabase.storage.from(IMAGE_BUCKET).createSignedUploadUrl(sourcePath),
        ])
        if (code.error) throw new Error(`next_image_code: ${code.error.code}`)
        if (signed.error) throw new Error(`createSignedUploadUrl: ${signed.error.name}`)
        return { imageId, code: code.data, sourcePath, uploadUrl: signed.data.signedUrl }
      })
    )
    return { ok: true, items }
  } catch (error) {
    console.error("[upload] reserve failed", error instanceof Error ? error.message : "unknown")
    return { ok: false, error: "Không chuẩn bị tải lên được. Vui lòng thử lại." }
  }
}

/**
 * Step 2: validate the uploaded bytes, build original/medium/thumb with sharp and insert the row.
 * Idempotent per imageId, so "Thử lại" is safe after a network error.
 */
export async function finalizeUpload(input: unknown): Promise<FinalizeResult> {
  let userId: string
  try {
    userId = (await requireRole(...UPLOADERS)).id
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
  const parsed = finalizeInputSchema.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = issue?.path[0]
    return {
      ok: false,
      error: issue?.message ?? "Dữ liệu không hợp lệ",
      field: field === "code" || field === "postedAt" ? field : undefined,
    }
  }
  const data = parsed.data
  if (data.postedAt > todayInVietnam(new Date())) {
    return { ok: false, error: "Ngày đăng không được ở tương lai", field: "postedAt" }
  }

  const supabase = await createClient()
  const storage = supabase.storage.from(IMAGE_BUCKET)
  const folder = data.sourcePath.replace(/\/source$/, "")

  // Already saved by an earlier attempt whose response was lost.
  const existing = await supabase.from("images").select("code").eq("id", data.imageId).maybeSingle()
  if (existing.data) return { ok: true, code: existing.data.code }

  const taken = await supabase.from("images").select("id").eq("code", data.code).maybeSingle()
  if (taken.data) return { ok: false, error: `Mã ${data.code} đã tồn tại`, field: "code" }

  if (data.colors.length > 0) {
    const known = await supabase.from("colors").select("slug").in("slug", data.colors)
    if (known.error || known.data.length !== data.colors.length) {
      return { ok: false, error: "Có màu không thuộc bảng màu chuẩn", field: "colors" }
    }
  }

  const download = await storage.download(data.sourcePath)
  if (download.error) {
    console.error("[upload] source missing", download.error.name)
    return { ok: false, error: "Không tìm thấy ảnh vừa tải lên. Hãy thử tải lại." }
  }
  if (download.data.size > MAX_FILE_BYTES) return { ok: false, error: "Ảnh vượt quá 25MB" }
  const bytes = Buffer.from(await download.data.arrayBuffer())

  const mime = sniffImageType(bytes.subarray(0, SNIFF_BYTES))
  if (!mime) return { ok: false, error: "Tệp không phải ảnh JPG, PNG, HEIC hoặc WebP" }

  let processed
  try {
    processed = await processImage(bytes, mime)
  } catch (error) {
    if (error instanceof ImageDecodeError) {
      return {
        ok: false,
        error:
          mime === "image/heic"
            ? "Máy chủ chưa đọc được ảnh HEIC này. Hãy xuất ảnh sang JPG rồi tải lại."
            : "Ảnh bị hỏng hoặc không đọc được.",
      }
    }
    throw error
  }

  const paths = {
    original: `${folder}/original.${processed.original.ext}`,
    medium: `${folder}/medium.webp`,
    thumb: `${folder}/thumb.webp`,
  }
  const uploads = await Promise.all(
    (["original", "medium", "thumb"] as const).map((kind) =>
      storage.upload(paths[kind], processed[kind].buffer, {
        contentType: processed[kind].mime,
        upsert: true,
        // A path never changes content (one folder per image), so browsers may keep it.
        cacheControl: IMMUTABLE_CACHE_SECONDS,
      })
    )
  )
  const failed = uploads.find((result) => result.error)
  if (failed?.error) {
    console.error("[upload] storing derivatives failed", failed.error.name)
    return { ok: false, error: "Không lưu được ảnh. Vui lòng thử lại." }
  }

  const insert = await supabase.from("images").insert({
    id: data.imageId,
    code: data.code,
    storage_path: paths.original,
    thumb_path: paths.thumb,
    medium_path: paths.medium,
    blurhash: processed.blurhash,
    px_width: processed.width,
    px_height: processed.height,
    file_size: processed.original.buffer.length,
    mime: processed.original.mime,
    size_w_cm: data.sizeW,
    size_h_cm: data.sizeH,
    size_raw: data.sizeRaw,
    colors: data.colors,
    palette_hex: data.paletteHex.map((hex) => hex.toLowerCase()),
    stone_type: data.stoneType,
    note: data.note,
    ocr_text: data.ocrText,
    ocr_status: data.ocrStatus,
    ocr_confidence: data.ocrConfidence,
    posted_at: data.postedAt,
    created_by: userId,
  })
  if (insert.error) {
    if (insert.error.code === "23505" && insert.error.message.includes("code")) {
      return { ok: false, error: `Mã ${data.code} đã tồn tại`, field: "code" }
    }
    if (insert.error.code === "23503") return { ok: false, error: "Loại đá không tồn tại", field: "stoneType" }
    console.error("[upload] insert failed", insert.error.code)
    return { ok: false, error: "Không lưu được thông tin ảnh. Vui lòng thử lại." }
  }

  // Best effort: a leftover staging file is harmless and only the uploader can remove it.
  const cleanup = await storage.remove([data.sourcePath])
  if (cleanup.error) console.error("[upload] staging cleanup failed", cleanup.error.name)

  return { ok: true, code: data.code }
}

/** Inline duplicate check for the review table. */
export async function isCodeTaken(code: unknown): Promise<boolean> {
  try {
    await requireRole(...UPLOADERS)
  } catch (error) {
    // No answer rather than an error page; finalizeUpload checks the role again.
    if (error instanceof ForbiddenError) return false
    throw error
  }
  if (typeof code !== "string" || code.length > 32) return false
  const supabase = await createClient()
  const { data } = await supabase.from("images").select("id").eq("code", code).maybeSingle()
  return Boolean(data)
}
