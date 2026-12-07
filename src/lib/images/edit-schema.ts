import { z } from "zod"

import { MAX_SIDE_CM, MIN_SIDE_CM } from "@/lib/ocr/parse-size"
import { parseTags } from "@/lib/upload/review-state"
import {
  codeSchema,
  colorsSchema,
  isoDaySchema,
  sideSchema,
  stoneTypeSchema,
  tagsSchema,
  uuidSchema,
} from "@/lib/upload/schema"

/**
 * Editing an image on its detail page (CLAUDE.md Phase 1 · 5). Two layers:
 * - `editFormSchema`: what the react-hook-form fields hold (strings) → typed values;
 * - `imageEditSchema`: what the Server Action accepts, validated again on the server.
 */

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()

const sizeRule = { message: "Nhập đủ cả Rộng và Cao", path: ["sizeW"] }

export const imageEditSchema = z
  .object({
    id: uuidSchema,
    code: codeSchema,
    title: nullableText(120),
    colors: colorsSchema,
    sizeW: sideSchema.nullable(),
    sizeH: sideSchema.nullable(),
    stoneType: stoneTypeSchema,
    tags: tagsSchema,
    note: nullableText(2000),
    postedAt: isoDaySchema,
  })
  .refine((v) => (v.sizeW === null) === (v.sizeH === null), sizeRule)

export type ImageEditInput = z.input<typeof imageEditSchema>
export type ImageEditValues = z.output<typeof imageEditSchema>

const SIZE_MESSAGE = `Kích thước từ ${MIN_SIDE_CM} đến ${MAX_SIDE_CM} cm`

/** "120", "120,5", "" → number | null; anything else fails with a Vietnamese message. */
const cmText = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (value === "") return null
    const n = Number(value.replace(",", "."))
    if (!Number.isFinite(n) || n < MIN_SIDE_CM || n > MAX_SIDE_CM) {
      ctx.addIssue({ code: "custom", message: SIZE_MESSAGE })
      return z.NEVER
    }
    return Math.round(n * 10) / 10
  })

export const editFormSchema = z
  .object({
    code: codeSchema,
    title: z.string().trim().max(120, "Tối đa 120 ký tự"),
    colors: colorsSchema,
    sizeW: cmText,
    sizeH: cmText,
    stoneType: stoneTypeSchema,
    tags: z.string().transform(parseTags),
    note: z.string().trim().max(2000, "Tối đa 2000 ký tự"),
    postedAt: isoDaySchema,
  })
  .refine((v) => (v.sizeW === null) === (v.sizeH === null), sizeRule)

export type EditFormFields = z.input<typeof editFormSchema>
export type EditFormValues = z.output<typeof editFormSchema>

export type EditableImage = {
  id: string
  code: string
  title: string | null
  colors: string[]
  size_w_cm: number | null
  size_h_cm: number | null
  stone_type: string | null
  tags: string[]
  note: string | null
  posted_at: string
}

export function toFormFields(image: EditableImage): EditFormFields {
  return {
    code: image.code,
    title: image.title ?? "",
    colors: image.colors,
    sizeW: image.size_w_cm?.toString() ?? "",
    sizeH: image.size_h_cm?.toString() ?? "",
    stoneType: image.stone_type,
    tags: image.tags.join(", "),
    note: image.note ?? "",
    postedAt: image.posted_at,
  }
}

export function toEditInput(id: string, values: EditFormValues): ImageEditInput {
  return {
    id,
    code: values.code,
    title: values.title,
    colors: values.colors,
    sizeW: values.sizeW,
    sizeH: values.sizeH,
    stoneType: values.stoneType,
    tags: values.tags,
    note: values.note,
    postedAt: values.postedAt,
  }
}

export type UpdateImageResult =
  | { ok: true; code: string }
  | { ok: false; error: string; field?: keyof EditFormFields }
