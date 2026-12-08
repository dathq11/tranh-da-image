import type { Metadata, Viewport } from "next"
import { Be_Vietnam_Pro, Geist_Mono } from "next/font/google"
import { headers } from "next/headers"

import "./globals.css"
import { Providers } from "@/components/providers"
import { NONCE_HEADER } from "@/lib/security/csp"
import { cn } from "@/lib/utils"

const fontSans = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: "Stone Gallery",
    template: "%s · Stone Gallery",
  },
  description: "Quản lý và chia sẻ ảnh mẫu tranh đá",
  applicationName: "Stone Gallery",
  // Internal tool: keep everything out of search engines.
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Per-request CSP nonce (src/proxy.ts) for the theme script; this makes every page dynamic,
  // which they already are (session check).
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={cn("antialiased", fontSans.variable, fontMono.variable)}
    >
      <body className="min-h-dvh">
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  )
}
