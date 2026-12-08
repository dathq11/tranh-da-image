import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import { IMAGE_BUCKET } from "@/lib/supabase/storage"
import { isShareOpen, shareTokenSchema } from "@/lib/shares/schema"

/**
 * Data for the customer page /s/[token] (rule.md §5): read with the service role on the server,
 * checked for expiry, and reduced to public fields — code, size and signed image URLs. Never
 * the uploader, note, tags or storage paths.
 */

const VIEW_TTL_SECONDS = 60 * 60
const DOWNLOAD_TTL_SECONDS = 5 * 60

export type PublicShareImage = {
  code: string
  sizeW: number | null
  sizeH: number | null
  width: number | null
  height: number | null
  blurhash: string | null
  thumbUrl: string | null
  mediumUrl: string | null
}

export type PublicShare = {
  title: string | null
  expiresAt: string | null
  allowDownload: boolean
  images: PublicShareImage[]
}

export type PublicShareResult =
  | { status: "ok"; share: PublicShare }
  | { status: "expired"; title: string | null }
  | { status: "not-found" }

type ShareRow = { id: string; title: string | null; image_ids: string[]; allow_download: boolean; expires_at: string | null }

/** Looks a link up without counting a view; null when unknown, `open: false` when expired. */
async function findShare(token: string): Promise<(ShareRow & { open: boolean }) | null> {
  if (!shareTokenSchema.safeParse(token).success) return null
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("shares")
    .select("id, title, image_ids, allow_download, expires_at")
    .eq("token", token)
    .maybeSingle()
  if (error) {
    console.error("[share] lookup failed", error.code)
    throw new Error("Share lookup failed")
  }
  return data ? { ...data, open: isShareOpen(data.expires_at, new Date()) } : null
}

/** Live (not deleted) images of a share, in the order the staff member picked them. */
async function shareImages(ids: string[]) {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("images")
    .select("id, code, size_w_cm, size_h_cm, px_width, px_height, blurhash, thumb_path, medium_path, storage_path")
    .in("id", ids)
    .is("deleted_at", null)
  if (error) {
    console.error("[share] images failed", error.code)
    throw new Error("Share images failed")
  }
  const byId = new Map(data.map((row) => [row.id, row]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    return row ? [row] : []
  })
}

async function signMany(paths: string[], ttl: number): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map()
  const { data, error } = await createAdminClient().storage.from(IMAGE_BUCKET).createSignedUrls(paths, ttl)
  if (error) {
    console.error("[share] signing failed", error.name)
    return new Map()
  }
  return new Map(data.flatMap((entry) => (entry.path && entry.signedUrl ? [[entry.path, entry.signedUrl]] : [])))
}

/** Loads the page data and counts one view (only for links that are still open). */
export async function openPublicShare(token: string): Promise<PublicShareResult> {
  const share = await findShare(token)
  if (!share) return { status: "not-found" }
  if (!share.open) return { status: "expired", title: share.title }

  const rows = await shareImages(share.image_ids)
  const signed = await signMany(rows.flatMap((row) => [row.thumb_path, row.medium_path]), VIEW_TTL_SECONDS)

  const { error } = await createAdminClient().rpc("record_share_view", { p_id: share.id })
  if (error) console.error("[share] view count failed", error.code)

  return {
    status: "ok",
    share: {
      title: share.title,
      expiresAt: share.expires_at,
      allowDownload: share.allow_download,
      images: rows.map((row) => ({
        code: row.code,
        sizeW: row.size_w_cm,
        sizeH: row.size_h_cm,
        width: row.px_width,
        height: row.px_height,
        blurhash: row.blurhash,
        thumbUrl: signed.get(row.thumb_path) ?? null,
        mediumUrl: signed.get(row.medium_path) ?? null,
      })),
    },
  }
}

/** Title for <title>, without counting a view. */
export async function publicShareTitle(token: string): Promise<string | null> {
  const share = await findShare(token).catch(() => null)
  return share?.open ? share.title : null
}

export type ShareDownloadFile = { id: string; code: string; name: string; url: string }

/**
 * Signed original/medium URLs for a customer download. Only codes that belong to an open
 * link that allows downloads are signed; null when the link does not allow it.
 */
export async function signShareDownloads(
  token: string,
  codes: string[],
  variant: "original" | "medium",
  attachment: boolean
): Promise<ShareDownloadFile[] | null> {
  const share = await findShare(token)
  if (!share?.open || !share.allow_download) return null
  const wanted = new Set(codes)
  const rows = (await shareImages(share.image_ids)).filter((row) => wanted.has(row.code))
  const pathOf = (row: (typeof rows)[number]) => (variant === "medium" ? row.medium_path : row.storage_path)
  const nameOf = (row: (typeof rows)[number]) => `${row.code}.${pathOf(row).split(".").pop() ?? "jpg"}`

  if (attachment && rows.length === 1) {
    // Single download: name the file after the code (Content-Disposition from Storage).
    const row = rows[0]!
    const { data, error } = await createAdminClient()
      .storage.from(IMAGE_BUCKET)
      .createSignedUrl(pathOf(row), DOWNLOAD_TTL_SECONDS, { download: nameOf(row) })
    if (error) {
      console.error("[share] download signing failed", error.name)
      return []
    }
    return [{ id: row.code, code: row.code, name: nameOf(row), url: data.signedUrl }]
  }

  const signed = await signMany(rows.map(pathOf), DOWNLOAD_TTL_SECONDS)
  return rows.flatMap((row) => {
    const url = signed.get(pathOf(row))
    return url ? [{ id: row.code, code: row.code, name: nameOf(row), url }] : []
  })
}
