import type { SupabaseClient } from "@supabase/supabase-js"

import { applyFilterOps, type FilterOp } from "@/lib/filters/build-query"
import type { SortValue } from "@/lib/filters/schema"
import {
  PAGE_SIZE,
  cursorFilter,
  cursorFromRow,
  orderFor,
  type Cursor,
} from "@/lib/gallery/pagination"
import { IMAGE_BUCKET } from "@/lib/supabase/storage"
import type { Database } from "@/types/database"
import { GALLERY_COLUMNS, type GalleryImage } from "@/types/gallery"


/** rule.md §5: thumbnails are signed for 1 hour. */
export const THUMB_URL_TTL_SECONDS = 60 * 60

export type ImagePage = {
  items: GalleryImage[]
  nextCursor: Cursor | null
  /** Matching rows; only counted on the first page (null afterwards). */
  total: number | null
}

export class GalleryFetchError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message)
    this.name = "GalleryFetchError"
  }
}

/**
 * One page of the library using keyset pagination, plus signed thumbnail URLs.
 * Runs with the signed-in user's client, so RLS hides soft-deleted rows.
 */
export async function fetchImagePage(
  supabase: SupabaseClient<Database>,
  {
    sort,
    filterOps,
    cursor,
    signal,
  }: { sort: SortValue; filterOps: FilterOp[]; cursor: Cursor | null; signal?: AbortSignal }
): Promise<ImagePage> {
  const isFirstPage = cursor === null
  let query = applyFilterOps(
    supabase
      .from("images")
      .select(GALLERY_COLUMNS, isFirstPage ? { count: "exact" } : undefined)
      .is("deleted_at", null),
    filterOps
  )

  if (cursor) query = query.or(cursorFilter(cursor))
  for (const order of orderFor(sort)) {
    query = query.order(order.column, {
      ascending: order.ascending,
      nullsFirst: order.nullsFirst,
    })
  }
  // Fetch one extra row to know whether another page exists without counting.
  query = query.limit(PAGE_SIZE + 1)
  if (signal) query = query.abortSignal(signal)

  const { data, error, count } = await query
  if (error) throw new GalleryFetchError("Failed to load images", error.code)

  const hasMore = data.length > PAGE_SIZE
  const rows = hasMore ? data.slice(0, PAGE_SIZE) : data
  const last = rows.at(-1)

  const urls = await signThumbnails(supabase, rows.map((row) => row.thumb_path))

  return {
    items: rows.map((row) => ({ ...row, thumbUrl: urls.get(row.thumb_path) ?? null })),
    nextCursor: hasMore && last ? cursorFromRow(sort, last) : null,
    total: isFirstPage ? count : null,
  }
}

export async function signThumbnails(
  supabase: SupabaseClient<Database>,
  paths: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  if (paths.length === 0) return result

  const { data, error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .createSignedUrls(paths, THUMB_URL_TTL_SECONDS)

  // Missing thumbnails degrade to a placeholder instead of failing the whole page.
  if (error) {
    console.error("[gallery] failed to sign thumbnails", error.name)
    return result
  }
  for (const entry of data) {
    if (entry.path && entry.signedUrl && !entry.error) result.set(entry.path, entry.signedUrl)
  }
  return result
}
