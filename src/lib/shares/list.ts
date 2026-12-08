import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"

import { signThumbnails } from "@/lib/gallery/fetch-images"
import type { Database } from "@/types/database"

/** Rows for /shares (RLS: own links; admin sees everyone's). */

const LIST_LIMIT = 200
const PREVIEW_COUNT = 3

export type ShareListItem = {
  id: string
  token: string
  title: string | null
  imageCount: number
  allowDownload: boolean
  expiresAt: string | null
  createdAt: string
  viewCount: number
  creatorName: string | null
  previews: { code: string; url: string | null }[]
}

export async function listShares(supabase: SupabaseClient<Database>): Promise<ShareListItem[]> {
  const { data: shares, error } = await supabase
    .from("shares")
    .select("id, token, title, image_ids, allow_download, expires_at, created_at, view_count, created_by")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT)
  if (error) {
    console.error("[shares] list failed", error.code)
    throw new Error("Không tải được danh sách link")
  }

  const previewIds = [...new Set(shares.flatMap((share) => share.image_ids.slice(0, PREVIEW_COUNT)))]
  const creatorIds = [...new Set(shares.flatMap((share) => (share.created_by ? [share.created_by] : [])))]
  const [images, profiles] = await Promise.all([
    previewIds.length
      ? supabase.from("images").select("id, code, thumb_path").in("id", previewIds).is("deleted_at", null)
      : Promise.resolve({ data: [], error: null }),
    creatorIds.length
      ? supabase.from("profiles").select("id, full_name").in("id", creatorIds)
      : Promise.resolve({ data: [], error: null }),
  ])
  const imageRows = images.data ?? []
  const signed = await signThumbnails(supabase, imageRows.map((row) => row.thumb_path))
  const imageById = new Map(imageRows.map((row) => [row.id, { code: row.code, url: signed.get(row.thumb_path) ?? null }]))
  const nameById = new Map((profiles.data ?? []).map((row) => [row.id, row.full_name]))

  return shares.map((share) => ({
    id: share.id,
    token: share.token,
    title: share.title,
    imageCount: share.image_ids.length,
    allowDownload: share.allow_download,
    expiresAt: share.expires_at,
    createdAt: share.created_at,
    viewCount: share.view_count,
    creatorName: share.created_by ? (nameById.get(share.created_by) ?? null) : null,
    previews: share.image_ids.slice(0, PREVIEW_COUNT).flatMap((id) => {
      const image = imageById.get(id)
      return image ? [image] : []
    }),
  }))
}
