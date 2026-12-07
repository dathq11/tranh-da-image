"use client"

import { useWindowVirtualizer } from "@tanstack/react-virtual"
import * as React from "react"

import { ImageCard } from "@/components/gallery/image-card"
import type { SelectOptions } from "@/components/selection/use-gallery-selection"
import { useElementWidth } from "@/hooks/use-element-width"
import { THUMB_MIN_WIDTH, columnsFor, rowCount, type ThumbSize } from "@/lib/gallery/grid-layout"
import type { SelectedImage, Selection } from "@/lib/selection/selection"
import type { GalleryImage, GalleryLookups } from "@/types/gallery"

/** Gap between cells: 8px on phones, 12px from sm (Tailwind gap-2 / sm:gap-3). */
const GAP_PHONE = 8
const GAP = 12
/** Card chrome under the square image (padding + 2 text lines). */
const CAPTION_HEIGHT = 60
/** Start loading the next page when this many rows from the end. */
const PREFETCH_ROWS = 3

type ImageGridProps = {
  images: GalleryImage[]
  lookups: GalleryLookups
  thumbSize: ThumbSize
  fit: "contain" | "cover"
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
  /** Query string appended to detail links ("" or "?colors=…"). */
  detailQuery: string
  selection: Selection
  onSelect: (image: SelectedImage, options: SelectOptions) => void
}

/**
 * Responsive grid virtualised by rows against the window scroll (rule.md §9),
 * so mobile browsers keep their native scrolling and collapsing address bar.
 */
export function ImageGrid({
  images,
  lookups,
  thumbSize,
  fit,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  detailQuery,
  selection,
  onSelect,
}: ImageGridProps) {
  const selectionMode = selection.size > 0
  const [containerRef, width] = useElementWidth<HTMLDivElement>()
  const gap = width < 600 ? GAP_PHONE : GAP
  const columns = columnsFor(width, thumbSize, gap)
  const rows = rowCount(images.length, columns)
  const cellWidth = width > 0 ? (width - gap * (columns - 1)) / columns : THUMB_MIN_WIDTH[thumbSize]

  const [scrollMargin, setScrollMargin] = React.useState(0)
  React.useLayoutEffect(() => {
    const element = containerRef.current
    if (element) setScrollMargin(element.getBoundingClientRect().top + window.scrollY)
  }, [containerRef, width])

  const virtualizer = useWindowVirtualizer({
    count: rows,
    estimateSize: () => cellWidth + CAPTION_HEIGHT + gap,
    overscan: 3,
    scrollMargin,
  })

  // Re-measure when the layout changes (column count or cell width).
  React.useEffect(() => {
    virtualizer.measure()
  }, [virtualizer, columns, cellWidth])

  const virtualRows = virtualizer.getVirtualItems()
  const lastRowIndex = virtualRows.at(-1)?.index ?? -1

  React.useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && lastRowIndex >= rows - PREFETCH_ROWS) onLoadMore()
  }, [hasNextPage, isFetchingNextPage, lastRowIndex, rows, onLoadMore])

  const sizes = `${Math.round(cellWidth)}px`

  return (
    <div ref={containerRef} className="w-full">
      <ul
        aria-label="Danh sách ảnh"
        className="relative w-full"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualRows.map((row) => {
          const start = row.index * columns
          const rowImages = images.slice(start, start + columns)
          return (
            <li
              key={row.key}
              data-index={row.index}
              ref={virtualizer.measureElement}
              className="absolute inset-x-0 top-0 grid gap-2 pb-2 sm:gap-3 sm:pb-3"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                transform: `translateY(${row.start - virtualizer.options.scrollMargin}px)`,
              }}
            >
              {rowImages.map((image) => (
                <ImageCard
                  key={image.id}
                  image={image}
                  lookups={lookups}
                  sizes={sizes}
                  fit={fit}
                  href={`/images/${encodeURIComponent(image.code)}${detailQuery}`}
                  selected={selection.has(image.id)}
                  selectionMode={selectionMode}
                  onSelect={onSelect}
                />
              ))}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
