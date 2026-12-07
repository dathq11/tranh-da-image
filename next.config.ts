import type { NextConfig } from "next"

const isDev = process.env.NODE_ENV !== "production"

function supabaseOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!raw) return null
  try {
    return new URL(raw).origin
  } catch {
    return null
  }
}

const supabase = supabaseOrigin()
const TESSERACT_CDN = "https://cdn.jsdelivr.net"
const supabaseWs = supabase ? supabase.replace(/^http/, "ws") : null

// Basic CSP (rule.md §8). Inline scripts/styles are needed by Next.js hydration
// and next-themes without a nonce setup; tighten with nonces later if required.
const csp = [
  "default-src 'self'",
  // OCR (tesseract.js) loads its worker + WASM core from jsDelivr, pinned versions.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${TESSERACT_CDN}${isDev ? " 'unsafe-eval'" : ""}`,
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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Thumbnails are served from Supabase Storage via signed URLs.
    remotePatterns: supabase
      ? [{ protocol: "https", hostname: new URL(supabase).hostname, pathname: "/storage/v1/**" }]
      : [],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Customer share pages must never be indexed (rule.md §8).
        source: "/s/:token*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ]
  },
}

export default nextConfig
