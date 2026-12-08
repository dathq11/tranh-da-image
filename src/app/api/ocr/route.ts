import { NextResponse, type NextRequest } from "next/server"

import { getSessionProfile } from "@/lib/auth/session"
import { aiCandidates } from "@/lib/ocr/ai-candidates"
import { AiOcrError, AiOcrUnavailableError, readSizeWithAi } from "@/lib/ocr/ai-vision"
import { createRateLimiter } from "@/lib/ocr/rate-limit"

/**
 * POST /api/ocr (multipart, field `image`): reads the printed size off one photo with the
 * vision model (CLAUDE.md §7, AI OCR). The browser sends a downscaled JPEG, never the
 * original. Staff and admins only. The machine only suggests: callers fall back to
 * Tesseract on any non-200.
 */

/** The client sends ≤1280 px JPEGs (~100–400 KB); this leaves room without inviting abuse. */
const MAX_BYTES = 3 * 1024 * 1024
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"])
const NO_STORE = { "Cache-Control": "private, no-store" }
/** A full 200-photo batch plus headroom per minute (rule.md); over that the client falls back to Tesseract. */
const allow = createRateLimiter(300, 60_000)

export async function POST(request: NextRequest) {
  const profile = await getSessionProfile()
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE })

  if (!allow(profile.id)) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: NO_STORE })

  const length = Number(request.headers.get("content-length") ?? 0)
  if (length > MAX_BYTES + 64 * 1024) return NextResponse.json({ error: "Too large" }, { status: 413, headers: NO_STORE })

  const form = await request.formData().catch(() => null)
  const image = form?.get("image")
  if (!(image instanceof Blob) || !ACCEPTED.has(image.type) || image.size === 0 || image.size > MAX_BYTES) {
    return NextResponse.json({ error: "Bad request" }, { status: 400, headers: NO_STORE })
  }

  try {
    const reading = await readSizeWithAi(new Uint8Array(await image.arrayBuffer()), image.type)
    return NextResponse.json(
      { text: reading.sizeText.trim() || null, candidates: aiCandidates(reading) },
      { headers: NO_STORE }
    )
  } catch (error) {
    if (error instanceof AiOcrUnavailableError) {
      return NextResponse.json({ error: "Not configured" }, { status: 503, headers: NO_STORE })
    }
    console.error("[ocr] AI read failed", error instanceof AiOcrError ? error.reason : "unknown")
    return NextResponse.json({ error: "AI OCR failed" }, { status: 502, headers: NO_STORE })
  }
}
