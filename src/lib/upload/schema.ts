import { z } from "zod"

import { isValidCode, normalizeCode } from "@/lib/code/generate-code"
import { MAX_FILES_PER_BATCH, MAX_FILE_BYTES, hasAcceptedExtension } from "@/lib/image/sniff"
import { MAX_SIDE_CM, MIN_SIDE_CM } from "@/lib/ocr/parse-size"

/** Shared by the upload form and its Server Actions (validated again on the server). */

export const OCR_STATUSES = ["pending", "done", "failed", "skipped"] as const
const SLUG = /^[a-z0-9-]{1,40}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

export const reserveInputSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().min(1).max(255).refine(hasAcceptedExtension, "Chỉ nhận JPG, PNG, HEIC, WebP"),
        size: z.number().int().min(1).max(MAX_FILE_BYTES, "Ảnh vượt quá 25MB"),
      })
    )
    .min(1)
    .max(MAX_FILES_PER_BATCH, `Tối đa ${MAX_FILES_PER_BATCH} ảnh mỗi lần`),
})
export type ReserveInput = z.infer<typeof reserveInputSchema>

export type Reservation = {
  imageId: string
  code: string
  /** Staging object the browser uploads to; the server replaces it with original/medium/thumb. */
  sourcePath: string
  /** Signed upload URL (valid 2 hours). Never logged. */
  uploadUrl: string
}

/** `2026/12/{uuid}/source` for that exact image. */
export function stagingPath(yyyy: string, mm: string, imageId: string): string {
  return `${yyyy}/${mm}/${imageId}/source`
}

export function isStagingPathFor(path: string, imageId: string): boolean {
  const match = /^(\d{4})\/(\d{2})\/([0-9a-f-]{36})\/source$/.exec(path)
  return Boolean(match && match[3] === imageId)
}

/** Field schemas shared by upload (finalize) and the image detail edit form. */
export const sideSchema = z.number().min(MIN_SIDE_CM).max(MAX_SIDE_CM)
export const codeSchema = z
  .string()
  .transform(normalizeCode)
  .refine(isValidCode, "Mã chỉ gồm chữ in hoa, số và dấu gạch (2–32 ký tự)")
export const colorsSchema = z.array(z.string().regex(SLUG)).max(13)
export const stoneTypeSchema = z.string().regex(SLUG).nullable()
/** "Mô tả": free text searchable from the library; blank becomes null. */
export const NOTE_MAX = 2000
export const noteSchema = z
  .string()
  .trim()
  .max(NOTE_MAX, `Tối đa ${NOTE_MAX} ký tự`)
  .transform((v) => (v === "" ? null : v))
  .nullable()
export const isoDaySchema = z.string().regex(ISO_DAY)
export const uuidSchema = z.string().regex(UUID)
const side = sideSchema

export const imageFieldsSchema = z
  .object({
    code: codeSchema,
    colors: colorsSchema,
    paletteHex: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).max(5),
    sizeW: side.nullable(),
    sizeH: side.nullable(),
    sizeRaw: z.string().max(120).nullable(),
    stoneType: stoneTypeSchema,
    note: noteSchema,
    postedAt: isoDaySchema,
    ocrStatus: z.enum(OCR_STATUSES),
    ocrText: z.string().max(4000).nullable(),
    ocrConfidence: z.number().min(0).max(1).nullable(),
  })
  .refine((v) => (v.sizeW === null) === (v.sizeH === null), {
    message: "Nhập đủ cả Rộng và Cao",
    path: ["sizeW"],
  })

export const finalizeInputSchema = z
  .object({ imageId: z.string().regex(UUID), sourcePath: z.string() })
  .and(imageFieldsSchema)
  .refine((v) => isStagingPathFor(v.sourcePath, v.imageId), { message: "Invalid source path", path: ["sourcePath"] })

export type FinalizeInput = z.input<typeof finalizeInputSchema>

export type FinalizeResult =
  | { ok: true; code: string }
  | { ok: false; error: string; field?: "code" | "postedAt" | "stoneType" | "colors" }
