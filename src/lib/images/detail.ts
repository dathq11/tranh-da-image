import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"

import { todayInVietnam } from "@/lib/date/vietnam"
import { applyFilterOps, buildFilterOps } from "@/lib/filters/build-query"
import { loadGalleryState } from "@/lib/filters/schema"
import { signThumbnails, THUMB_URL_TTL_SECONDS } from "@/lib/gallery/fetch-images"
import { cursorFilter, cursorFilterBefore, cursorFromRow, orderFor, reverseOrder, type OrderSpec } from "@/lib/gallery/pagination"
import { IMAGE_BUCKET } from "@/lib/supabase/storage"
import type { Database, Tables } from "@/types/database"
import { GALLERY_COLUMNS, type GalleryImage } from "@/types/gallery"

/** Data for `/images/[code]` (CLAUDE.md Phase 1 · 5). Runs with the user's client, so RLS applies. */

const DETAIL_COLUMNS =
  "id, code, title, storage_path, medium_path, thumb_path, blurhash, px_width, px_height, file_size, mime, size_w_cm, size_h_cm, size_raw, size_area, orientation, colors, palette_hex, stone_type, tags, note, ocr_status, ocr_confidence, posted_at, created_by, created_at, updated_at" as const

export type ImageDetailRow = Pick<
  Tables<"images">,
  | "id"
  | "code"
  | "title"
  | "storage_path"
  | "medium_path"
  | "thumb_path"
  | "blurhash"
  | "px_width"
  | "px_height"
  | "file_size"
  | "mime"
  | "size_w_cm"
  | "size_h_cm"
  | "size_raw"
  | "size_area"
  | "orientation"
  | "colors"
  | "palette_hex"
  | "stone_type"
  | "tags"
  | "note"
  | "ocr_status"
  | "ocr_confidence"
  | "posted_at"
  | "created_by"
  | "created_at"
  | "updated_at"
>

type Client = SupabaseClient<Database>

export async function getImageByCode(supabase: Client, code: string): Promise<ImageDetailRow | null> {
  const { data, error } = await supabase
    .from("images")
    .select(DETAIL_COLUMNS)
    .eq("code", code)
    .is("deleted_at", null)
    .maybeSingle()
  if (error) throw new Error(`Failed to load image: ${error.code}`)
  return data
}

/**
 * Signed medium URLs are reused for a while (per server instance) so the same photo keeps the
 * same URL: the browser cache then serves it, and a neighbour preloaded on one page is the
 * exact URL the next page shows. Only called with paths read through RLS for this user.
 */
const MEDIUM_URL_REUSE_MS = 40 * 60 * 1000
const MEDIUM_URL_CACHE_MAX = 500
const mediumUrlCache = new Map<string, { url: string; until: number }>()

/** The 1600 px WebP shown in the viewer, signed like thumbnails (1 hour). */
export async function signMediumUrl(supabase: Client, path: string): Promise<string | null> {
  const now = Date.now()
  const cached = mediumUrlCache.get(path)
  if (cached && cached.until > now) return cached.url

  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrl(path, THUMB_URL_TTL_SECONDS)
  if (error) {
    console.error("[detail] failed to sign medium image", error.name)
    return null
  }
  if (mediumUrlCache.size >= MEDIUM_URL_CACHE_MAX) {
    for (const [key, entry] of mediumUrlCache) if (entry.until <= now) mediumUrlCache.delete(key)
    if (mediumUrlCache.size >= MEDIUM_URL_CACHE_MAX) mediumUrlCache.clear()
  }
  mediumUrlCache.set(path, { url: data.signedUrl, until: now + MEDIUM_URL_REUSE_MS })
  return data.signedUrl
}

type Neighbour = { code: string; mediumPath: string } | null
export type Neighbours = { prev: Neighbour; next: Neighbour }

/**
 * Previous/next image in the library's current results (design.md §7: ←/→). The gallery links
 * here with its query string, so the same filters and sort are read back from the URL.
 */
export async function getNeighbours(
  supabase: Client,
  image: ImageDetailRow,
  searchParams: Record<string, string | string[] | undefined>
): Promise<Neighbours> {
  const { sort, ...filters } = loadGalleryState(searchParams)
  const ops = buildFilterOps(filters, { today: todayInVietnam(new Date()) })
  const cursor = cursorFromRow(sort, image)

  const step = async (filter: string, order: OrderSpec[]) => {
    let query = applyFilterOps(supabase.from("images").select("code, medium_path").is("deleted_at", null), ops).or(filter)
    for (const spec of order) query = query.order(spec.column, { ascending: spec.ascending, nullsFirst: spec.nullsFirst })
    const { data, error } = await query.limit(1)
    if (error) {
      console.error("[detail] neighbour query failed", error.code)
      return null
    }
    const row = data[0]
    return row ? { code: row.code, mediumPath: row.medium_path } : null
  }

  const [prev, next] = await Promise.all([
    step(cursorFilterBefore(cursor), reverseOrder(orderFor(sort))),
    step(cursorFilter(cursor), orderFor(sort)),
  ])
  return { prev, next }
}

/** design.md §7 "Ảnh tương tự": same colours, size within 20% (SQL function similar_images). */
export async function getSimilarImages(supabase: Client, id: string, limit = 12): Promise<GalleryImage[]> {
  const { data, error } = await supabase.rpc("similar_images", { p_id: id, p_limit: limit }).select(GALLERY_COLUMNS)
  if (error) {
    console.error("[detail] similar images failed", error.code)
    return []
  }
  const urls = await signThumbnails(supabase, data.map((row) => row.thumb_path))
  return data.map((row) => ({ ...row, thumbUrl: urls.get(row.thumb_path) ?? null }))
}
