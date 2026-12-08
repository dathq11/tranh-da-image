/**
 * Content-Security-Policy (rule.md §8), sent per request from src/proxy.ts so that inline scripts
 * need the request's nonce instead of 'unsafe-inline'. Next.js reads the nonce from this header
 * during rendering and adds it to its own scripts.
 */
export const NONCE_HEADER = "x-nonce"

/** OCR (tesseract.js) loads its worker + WASM core from jsDelivr, pinned versions. */
const TESSERACT_CDN = "https://cdn.jsdelivr.net"

export function createNonce(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}

function originOf(raw: string | undefined): string | null {
  if (!raw) return null
  try {
    return new URL(raw).origin
  } catch {
    return null
  }
}

export function buildCsp({ nonce, supabaseUrl, isDev }: { nonce: string; supabaseUrl?: string; isDev: boolean }): string {
  const supabase = originOf(supabaseUrl)
  const supabaseWs = supabase ? supabase.replace(/^http/, "ws") : null
  return [
    "default-src 'self'",
    // No 'strict-dynamic': it would drop the jsDelivr allowlist the OCR worker relies on.
    `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval' ${TESSERACT_CDN}${isDev ? " 'unsafe-eval'" : ""}`,
    // Style attributes (Base UI positioning, chart colours) still need inline styles.
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", supabase].filter(Boolean).join(" "),
    "font-src 'self' data:",
    ["connect-src 'self'", TESSERACT_CDN, supabase, supabaseWs].filter(Boolean).join(" "),
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ")
}
