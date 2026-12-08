"use client"

import { decode } from "blurhash"
import { ImageOffIcon } from "lucide-react"
import Image from "next/image"
import * as React from "react"

import { cn } from "@/lib/utils"

type ImageThumbProps = {
  src: string | null
  alt: string
  blurhash: string | null
  /** `sizes` hint matching the rendered cell width. */
  sizes: string
  /** design.md §4.1: contain by default (never crop a stone), cover when "Lấp đầy ô" is on. */
  fit?: "contain" | "cover"
  className?: string
}

const BLUR_SIZE = 32

/**
 * Square thumbnail: shimmering skeleton (over the blurhash when there is one) → fade-in WebP.
 * No filters are applied to the image (rule.md §13: never alter stone colours).
 */
export function ImageThumb({ src, alt, blurhash, sizes, fit = "contain", className }: ImageThumbProps) {
  const [status, setStatus] = React.useState<"loading" | "loaded" | "failed">("loading")
  const placeholder = useBlurhashDataUrl(blurhash)
  const loaded = status === "loaded"
  const showFallback = !src || status === "failed"

  return (
    <div
      className={cn("relative aspect-square overflow-hidden rounded-md bg-surface-muted", className)}
      // The blurhash only covers the loading moment: once the photo is in, letterbox areas
      // fall back to the neutral surface so no foreign colour sits next to the stone.
      style={placeholder && !loaded ? { backgroundImage: `url(${placeholder})`, backgroundSize: "cover" } : undefined}
    >
      {!loaded && !showFallback && <div aria-hidden className="skeleton-shimmer" />}
      {src && status !== "failed" && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          // Thumbnails are already 400px WebP; signed URLs change hourly, so skip the optimiser cache.
          unoptimized
          loading="lazy"
          draggable={false}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("failed")}
          className={cn(
            "transition-opacity duration-200 ease-out",
            fit === "cover" ? "object-cover" : "object-contain",
            loaded ? "opacity-100" : "opacity-0"
          )}
        />
      )}
      {showFallback && (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
          <ImageOffIcon aria-hidden className="size-6" />
          <span className="sr-only">Không tải được ảnh {alt}</span>
        </div>
      )}
    </div>
  )
}

const blurCache = new Map<string, string | null>()

const noopSubscribe = () => () => {}

/**
 * Decodes a blurhash into a tiny PNG data URL once per hash. Needs a canvas, so it is client-only:
 * the server snapshot is `false` and the first client render matches it (no hydration mismatch),
 * then the placeholder appears on the next render.
 */
function useBlurhashDataUrl(hash: string | null): string | null {
  const isClient = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )
  return React.useMemo(() => {
    if (!hash || !isClient) return null
    const cached = blurCache.get(hash)
    if (cached !== undefined) return cached
    let url: string | null = null
    try {
      const pixels = decode(hash, BLUR_SIZE, BLUR_SIZE)
      const canvas = document.createElement("canvas")
      canvas.width = BLUR_SIZE
      canvas.height = BLUR_SIZE
      const ctx = canvas.getContext("2d")
      if (ctx) {
        const imageData = ctx.createImageData(BLUR_SIZE, BLUR_SIZE)
        imageData.data.set(pixels)
        ctx.putImageData(imageData, 0, 0)
        url = canvas.toDataURL()
      }
    } catch {
      url = null // Invalid hash: plain surface colour is a fine fallback.
    }
    blurCache.set(hash, url)
    return url
  }, [hash, isClient])
}
