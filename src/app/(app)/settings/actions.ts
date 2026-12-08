"use server"

import { revalidatePath } from "next/cache"

import { ForbiddenError, requireRole } from "@/lib/auth/session"
import {
  catalogSlugSchema,
  colorFormSchema,
  moveColorSchema,
  moveInOrder,
  slugify,
  sortValue,
  stoneTypeFormSchema,
  updateColorSchema,
  updateStoneTypeSchema,
  type CatalogResult,
} from "@/lib/settings/schema"
import { createClient } from "@/lib/supabase/server"

/** Colors and stone types are admin-only (CLAUDE.md §2); RLS enforces the same. */
async function guard(): Promise<CatalogResult | null> {
  try {
    await requireRole("admin")
    return null
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message }
    throw error
  }
}

const firstIssue = (issues: { message: string; path: PropertyKey[] }[]): CatalogResult => {
  const issue = issues[0]
  const field = issue?.path[0]
  return {
    ok: false,
    error: issue?.message ?? "Dữ liệu không hợp lệ",
    field: field === "name" || field === "hex" ? field : undefined,
  }
}

const failed = (action: string, code: string): CatalogResult => {
  console.error(`[settings] ${action} failed`, code)
  return { ok: false, error: "Không lưu được. Vui lòng thử lại." }
}

function done(): CatalogResult {
  // Every page that lists colors or stone types (library filters, upload, detail).
  revalidatePath("/", "layout")
  return { ok: true }
}

async function nameTaken(table: "colors" | "stone_types", name: string, exceptSlug?: string) {
  const supabase = await createClient()
  let query = supabase.from(table).select("slug").ilike("name_vi", name.replace(/[\\%_]/g, (c) => `\\${c}`))
  if (exceptSlug) query = query.neq("slug", exceptSlug)
  const { data } = await query.limit(1)
  return Boolean(data?.length)
}

// ---------------------------------------------------------------------------
// Stone types
// ---------------------------------------------------------------------------

export async function createStoneType(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = stoneTypeFormSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error.issues)
  const { name } = parsed.data
  if (await nameTaken("stone_types", name)) return { ok: false, error: "Đã có loại đá này", field: "name" }

  const supabase = await createClient()
  const { error } = await supabase.from("stone_types").insert({ slug: slugify(name), name_vi: name })
  if (error?.code === "23505") return { ok: false, error: "Đã có loại đá trùng tên", field: "name" }
  if (error) return failed("create stone type", error.code)
  return done()
}

export async function updateStoneType(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = updateStoneTypeSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error.issues)
  const { slug, name } = parsed.data
  if (await nameTaken("stone_types", name, slug)) return { ok: false, error: "Đã có loại đá này", field: "name" }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("stone_types")
    .update({ name_vi: name })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle()
  if (error) return failed("update stone type", error.code)
  if (!data) return { ok: false, error: "Loại đá không còn tồn tại" }
  return done()
}

export async function deleteStoneType(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const slug = catalogSlugSchema.safeParse(input)
  if (!slug.success) return { ok: false, error: "Mục không hợp lệ" }

  const supabase = await createClient()
  // Admins see soft-deleted rows too, which still reference the type (foreign key).
  const { count, error: countError } = await supabase
    .from("images")
    .select("id", { count: "exact", head: true })
    .eq("stone_type", slug.data)
  if (countError) return failed("count stone type usage", countError.code)
  if (count) return { ok: false, error: `Đang dùng cho ${count} ảnh — đổi loại đá của các ảnh đó trước khi xoá` }

  const { error } = await supabase.from("stone_types").delete().eq("slug", slug.data)
  if (error?.code === "23503") return { ok: false, error: "Loại đá đang được ảnh sử dụng" }
  if (error) return failed("delete stone type", error.code)
  return done()
}

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

export async function createColor(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = colorFormSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error.issues)
  const { name, hex } = parsed.data
  if (await nameTaken("colors", name)) return { ok: false, error: "Đã có màu này", field: "name" }

  const supabase = await createClient()
  const { data: last } = await supabase.from("colors").select("sort").order("sort", { ascending: false }).limit(1)
  const sort = (last?.[0]?.sort ?? 0) + 10
  const { error } = await supabase.from("colors").insert({ slug: slugify(name), name_vi: name, hex, sort })
  if (error?.code === "23505") return { ok: false, error: "Đã có màu trùng tên", field: "name" }
  if (error) return failed("create color", error.code)
  return done()
}

export async function updateColor(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = updateColorSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error.issues)
  const { slug, name, hex } = parsed.data
  if (await nameTaken("colors", name, slug)) return { ok: false, error: "Đã có màu này", field: "name" }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("colors")
    .update({ name_vi: name, hex })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle()
  if (error) return failed("update color", error.code)
  if (!data) return { ok: false, error: "Màu không còn tồn tại" }
  return done()
}

export async function deleteColor(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const slug = catalogSlugSchema.safeParse(input)
  if (!slug.success) return { ok: false, error: "Mục không hợp lệ" }

  const supabase = await createClient()
  // images.colors has no foreign key, so a deleted color would leave dangling slugs behind.
  const { count, error: countError } = await supabase
    .from("images")
    .select("id", { count: "exact", head: true })
    .contains("colors", [slug.data])
  if (countError) return failed("count color usage", countError.code)
  if (count) return { ok: false, error: `Đang dùng cho ${count} ảnh — bỏ màu này khỏi các ảnh đó trước khi xoá` }

  const { error } = await supabase.from("colors").delete().eq("slug", slug.data)
  if (error) return failed("delete color", error.code)
  return done()
}

/** Order shown in the color filter and pickers. */
export async function moveColor(input: unknown): Promise<CatalogResult> {
  const denied = await guard()
  if (denied) return denied
  const parsed = moveColorSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ" }

  const supabase = await createClient()
  const { data: colors, error } = await supabase.from("colors").select("slug, sort").order("sort").order("slug")
  if (error) return failed("load colors", error.code)
  const index = colors.findIndex((color) => color.slug === parsed.data.slug)
  const next = moveInOrder(colors, index, parsed.data.direction)
  if (!next) return { ok: true }

  // Renumber only the rows whose position changed.
  const changed = next
    .map((color, position) => ({ slug: color.slug, sort: sortValue(position), before: color.sort }))
    .filter((row) => row.sort !== row.before)
  const results = await Promise.all(
    changed.map((row) => supabase.from("colors").update({ sort: row.sort }).eq("slug", row.slug))
  )
  const failure = results.find((result) => result.error)
  if (failure?.error) return failed("reorder colors", failure.error.code)
  return done()
}
