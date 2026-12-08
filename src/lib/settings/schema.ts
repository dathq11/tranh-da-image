import { z } from "zod"

/**
 * Catalog editing on /settings (CLAUDE.md §2: admin manages colors and stone types).
 * Slugs are derived from the Vietnamese name once, on creation, and never change: images store
 * them (images.colors, images.stone_type) and filter links in the URL use them.
 */

/** "Đá xuyên sáng" → "da-xuyen-sang". */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "")
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const nameSchema = z
  .string()
  .trim()
  .min(1, "Nhập tên")
  .max(40, "Tên tối đa 40 ký tự")
  .refine((name) => slugify(name).length > 0, "Tên cần có chữ hoặc số")

const slugSchema = z.string().regex(SLUG_PATTERN, "Mục không hợp lệ").max(40)

export const hexSchema = z
  .string()
  .trim()
  .regex(/^#?[0-9a-fA-F]{6}$/, "Mã màu dạng #A1B2C3")
  .transform((hex) => `#${hex.replace(/^#/, "").toUpperCase()}`)

export const stoneTypeFormSchema = z.object({ name: nameSchema })
export type StoneTypeFormValues = z.infer<typeof stoneTypeFormSchema>

export const colorFormSchema = z.object({ name: nameSchema, hex: hexSchema })
export type ColorFormFields = z.input<typeof colorFormSchema>
export type ColorFormValues = z.output<typeof colorFormSchema>

export const updateStoneTypeSchema = stoneTypeFormSchema.extend({ slug: slugSchema })
export const updateColorSchema = colorFormSchema.extend({ slug: slugSchema })
export const catalogSlugSchema = slugSchema
export const moveColorSchema = z.object({ slug: slugSchema, direction: z.enum(["up", "down"]) })

export type CatalogResult = { ok: true } | { ok: false; error: string; field?: "name" | "hex" }

/** New order after moving one item up/down; null when it is already at that end. */
export function moveInOrder<T>(items: readonly T[], index: number, direction: "up" | "down"): T[] | null {
  const target = direction === "up" ? index - 1 : index + 1
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return null
  const next = [...items]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item as T)
  return next
}

/** Sort values are spaced by 10 so a manual SQL insert can still slot in between. */
export const sortValue = (position: number) => (position + 1) * 10
