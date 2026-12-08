"use client"

import Link from "next/link"
import * as React from "react"

import { ColorSwatches } from "@/components/gallery/color-swatch"
import { ImageThumb } from "@/components/gallery/image-thumb"
import type { SelectOptions } from "@/components/selection/use-gallery-selection"
import { Checkbox } from "@/components/ui/checkbox"
import { formatOrientation, formatSize, imageAlt } from "@/lib/gallery/format"
import type { SelectedImage } from "@/lib/selection/selection"
import { cn } from "@/lib/utils"
import type { GalleryImage, GalleryLookups } from "@/types/gallery"

type ImageCardProps = {
  image: GalleryImage
  lookups: GalleryLookups
  sizes: string
  fit: "contain" | "cover"
  /** Detail page link, carrying the library's query string (design.md §7 ←/→). */
  href: string
  selected: boolean
  /** While anything is selected, a click on the card selects instead of opening it. */
  selectionMode: boolean
  onSelect: (image: SelectedImage, options: SelectOptions) => void
}

/** True when a checkbox change came from a Shift+click (range selection). */
export function isRangeEvent(event: Event | undefined): boolean {
  return Boolean(event && "shiftKey" in event && event.shiftKey === true)
}

/** design.md §4.1 ImageCard: thumbnail · code + up to 3 swatches · size and orientation. */
export const ImageCard = React.memo(function ImageCard({
  image,
  lookups,
  sizes,
  fit,
  href,
  selected,
  selectionMode,
  onSelect,
}: ImageCardProps) {
  const size = formatSize(image.size_w_cm, image.size_h_cm)
  const orientation = formatOrientation(image.orientation)
  const colorNames = image.colors.flatMap((slug) => {
    const name = lookups.colors[slug]?.name_vi
    return name ? [name] : []
  })

  const item = { id: image.id, code: image.code }

  return (
    <div
      className="group/card relative min-w-0"
      // Stop Shift+mousedown from starting a text selection across the grid.
      onMouseDown={(event) => {
        if (event.shiftKey) event.preventDefault()
      }}
    >
      <Link
        href={href}
        // Each card would otherwise prefetch its detail page (auth + queries) on every scroll.
        prefetch={false}
        data-selected={selected || undefined}
        onClick={(event) => {
          // Ctrl/Cmd+click keeps the browser's "open in new tab".
          if (event.metaKey || event.ctrlKey) return
          if (selectionMode || event.shiftKey) {
            event.preventDefault()
            onSelect(item, { range: event.shiftKey })
          }
        }}
        onKeyDown={(event) => {
          if (event.key === " ") {
            event.preventDefault()
            onSelect(item, { range: event.shiftKey })
          }
        }}
        className="flex min-w-0 flex-col gap-2 rounded-md border bg-surface p-1.5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-selected:border-primary data-selected:ring-2 data-selected:ring-primary sm:p-2"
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
      {/* design.md §4.1: checkbox shows on hover/focus, always on touch screens or once selecting. */}
      <div
        className={cn(
          "absolute top-3 left-3 flex size-7 items-center justify-center rounded-md border bg-surface/90 transition-opacity sm:top-3.5 sm:left-3.5",
          selectionMode || selected
            ? "opacity-100"
            : "opacity-0 group-focus-within/card:opacity-100 group-hover/card:opacity-100 pointer-coarse:opacity-100"
        )}
      >
        <Checkbox
          checked={selected}
          onCheckedChange={(_, details) => onSelect(item, { range: isRangeEvent(details.event) })}
          aria-label={`Chọn ảnh ${image.code}`}
          className="size-5 bg-surface"
        />
      </div>
    </div>
  )
})
