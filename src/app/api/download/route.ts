import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { isValidCode } from "@/lib/code/generate-code"
import { getSessionProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { IMAGE_BUCKET } from "@/lib/supabase/storage"

/**
 * Signs a short-lived URL for an image file and redirects to it (rule.md §3/§5: Route Handler
 * for download signing; originals are signed for 5 minutes). The URL never reaches our logs.
 *
 *   /api/download?code=TD-000123                 → original, as an attachment named TD-000123.jpg
 *   /api/download?code=TD-000123&inline=1        → original, shown in the viewer when zooming
 *   /api/download?code=TD-000123&variant=medium  → 1600 px WebP (copy to clipboard)
 */

const DOWNLOAD_TTL_SECONDS = 5 * 60

const querySchema = z.object({
  code: z.string().refine(isValidCode),
  variant: z.enum(["original", "medium"]).default("original"),
  inline: z.enum(["1"]).optional(),
})

export async function GET(request: NextRequest) {
  const profile = await getSessionProfile()
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 })
  const { code, variant, inline } = parsed.data

  const supabase = await createClient()
  const { data: image, error } = await supabase
    .from("images")
    .select("storage_path, medium_path")
    .eq("code", code)
    .is("deleted_at", null)
    .maybeSingle()
  if (error) {
    console.error("[download] lookup failed", error.code)
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 })
  }
  if (!image) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const path = variant === "medium" ? image.medium_path : image.storage_path
  const extension = path.split(".").pop() ?? "jpg"
  const { data: signed, error: signError } = await supabase.storage
    .from(IMAGE_BUCKET)
    // Only the original is offered as a named attachment; the medium WebP is fetched by the page.
    .createSignedUrl(path, DOWNLOAD_TTL_SECONDS, inline || variant === "medium" ? undefined : { download: `${code}.${extension}` })
  if (signError) {
    console.error("[download] signing failed", signError.name)
    return NextResponse.json({ error: "Signing failed" }, { status: 500 })
  }

  return NextResponse.redirect(signed.signedUrl, {
    status: 302,
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  })
}
