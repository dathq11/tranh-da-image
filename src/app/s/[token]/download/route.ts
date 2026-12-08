import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { isValidCode } from "@/lib/code/generate-code"
import { signShareDownloads } from "@/lib/shares/public"
import { SIGN_BATCH_MAX, ZIP_VARIANTS } from "@/lib/zip/signed-files"

/**
 * Customer downloads for /s/[token] (public, no session). Every request re-checks that the link
 * is still open, allows downloads and contains the requested code; URLs live 5 minutes.
 *
 *   GET  /s/{token}/download?code=TD-000123        → 302 to the original, named TD-000123.jpg
 *   POST /s/{token}/download { codes, variant }    → JSON signed URLs for "Tải tất cả" (ZIP)
 */

const NO_STORE = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }

const codeSchema = z.string().refine(isValidCode)
const batchSchema = z.object({
  codes: z.array(codeSchema).min(1).max(SIGN_BATCH_MAX),
  variant: z.enum(ZIP_VARIANTS).default("original"),
})

type Context = { params: Promise<{ token: string }> }

export async function GET(request: NextRequest, { params }: Context) {
  const { token } = await params
  const code = codeSchema.safeParse(request.nextUrl.searchParams.get("code"))
  if (!code.success) return NextResponse.json({ error: "Bad request" }, { status: 400, headers: NO_STORE })

  const files = await signShareDownloads(token, [code.data], "original", true).catch(() => undefined)
  if (files === undefined) return NextResponse.json({ error: "Server error" }, { status: 500, headers: NO_STORE })
  if (files === null) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE })
  const file = files[0]
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE })
  return NextResponse.redirect(file.url, { status: 302, headers: NO_STORE })
}

export async function POST(request: NextRequest, { params }: Context) {
  const { token } = await params
  const parsed = batchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400, headers: NO_STORE })

  const files = await signShareDownloads(token, parsed.data.codes, parsed.data.variant, false).catch(() => undefined)
  if (files === undefined) return NextResponse.json({ error: "Server error" }, { status: 500, headers: NO_STORE })
  if (files === null) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE })
  return NextResponse.json({ files }, { headers: NO_STORE })
}
