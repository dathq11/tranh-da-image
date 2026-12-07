"use client"

import Link from "next/link"
import * as React from "react"

import { ColorSwatches } from "@/components/gallery/color-swatch"
import { ImageThumb } from "@/components/gallery/image-thumb"
import { formatOrientation, formatSize, imageAlt } from "@/lib/gallery/format"
import type { GalleryImage, GalleryLookups } from "@/types/gallery"

type ImageCardProps = {
  image: GalleryImage
  lookups: GalleryLookups
  sizes: string
  fit: "contain" | "cover"
  /** Detail page link, carrying the library's query string (design.md §7 ←/→). */
  href: string
}

/** design.md §4.1 ImageCard: thumbnail · code + up to 3 swatches · size and orientation. */
export const ImageCard = React.memo(function ImageCard({ image, lookups, sizes, fit, href }: ImageCardProps) {
  const size = formatSize(image.size_w_cm, image.size_h_cm)
  const orientation = formatOrientation(image.orientation)
  const colorNames = image.colors.flatMap((slug) => {
    const name = lookups.colors[slug]?.name_vi
    return name ? [name] : []
  })

  return (
    <Link
      href={href}
      className="flex min-w-0 flex-col gap-2 rounded-md border bg-surface p-1.5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-2"
    >
      <ImageThumb
        src={image.thumbUrl}
        alt={imageAlt(image.code, colorNames, size)}
        blurhash={image.blurhash}
        sizes={sizes}
        fit={fit}
      />
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5 pb-0.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-sm font-semibold tabular">{image.code}</h3>
          <ColorSwatches slugs={image.colors} colors={lookups.colors} />
        </div>
        <p className="truncate text-xs text-muted-foreground tabular">
          {[size ?? "Chưa có kích thước", orientation].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  )
})
