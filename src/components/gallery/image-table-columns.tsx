"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"

import { ColorSwatches } from "@/components/gallery/color-swatch"
import { ImageThumb } from "@/components/gallery/image-thumb"
import { SelectAllHeader, SelectRowCell } from "@/components/gallery/table-selection"
import type { TableColumnId } from "@/components/gallery/use-view-prefs"
import type { SortValue } from "@/lib/filters/schema"
import { formatOrientation, formatPostedAt, formatSize, imageAlt } from "@/lib/gallery/format"
import type { GalleryImage, GalleryLookups } from "@/types/gallery"

export const COLUMN_LABELS: Record<TableColumnId, string> = {
  thumb: "Ảnh",
  code: "Mã",
  colors: "Màu",
  size: "Kích thước (cm)",
  orientation: "Hướng",
  stoneType: "Loại đá",
  note: "Mô tả",
  postedAt: "Ngày đăng",
  createdBy: "Người đăng",
}

/** Columns that cannot be hidden: without them a row is not identifiable. */
export const LOCKED_COLUMNS: readonly TableColumnId[] = ["thumb", "code"]

/** Header click → server sort (design.md §4.2: Mã, Kích thước, Ngày đăng). */
export const SORTABLE_COLUMNS: Partial<Record<TableColumnId, (current: SortValue) => SortValue>> = {
  code: () => "code",
  size: () => "size",
  postedAt: (current) => (current === "newest" ? "oldest" : "newest"),
}

export function sortDirectionFor(column: TableColumnId, sort: SortValue): "asc" | "desc" | null {
  if (column === "code" && sort === "code") return "asc"
  if (column === "size" && sort === "size") return "asc"
  if (column === "postedAt" && sort === "newest") return "desc"
  if (column === "postedAt" && sort === "oldest") return "asc"
  return null
}

/** Checkbox column; not part of TableColumnId so it can never be hidden. */
export const SELECT_COLUMN_ID = "select"

export function buildColumns(lookups: GalleryLookups, detailQuery: string): ColumnDef<GalleryImage>[] {
  return [
    {
      id: SELECT_COLUMN_ID,
      header: () => <SelectAllHeader />,
      cell: ({ row }) => <SelectRowCell image={row.original} />,
    },
    {
      id: "thumb",
      header: COLUMN_LABELS.thumb,
      cell: ({ row }) => {
        const image = row.original
        const names = image.colors.flatMap((slug) => {
          const name = lookups.colors[slug]?.name_vi
          return name ? [name] : []
        })
        return (
          <ImageThumb
            src={image.thumbUrl}
            alt={imageAlt(image.code, names, formatSize(image.size_w_cm, image.size_h_cm))}
            blurhash={image.blurhash}
            sizes="48px"
            className="size-10 rounded-sm group-data-[density=normal]/table:size-12"
          />
        )
      },
    },
    {
      id: "code",
      header: COLUMN_LABELS.code,
      cell: ({ row }) => (
        <Link
          href={`/images/${encodeURIComponent(row.original.code)}${detailQuery}`}
          prefetch={false}
          className="font-semibold tabular underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {row.original.code}
        </Link>
      ),
    },
    {
      id: "colors",
      header: COLUMN_LABELS.colors,
      cell: ({ row }) => (
        <ColorSwatches slugs={row.original.colors} colors={lookups.colors} max={5} withTooltip />
      ),
    },
    {
      id: "size",
      header: COLUMN_LABELS.size,
      cell: ({ row }) => {
        const { size_w_cm: w, size_h_cm: h } = row.original
        return w !== null && h !== null ? (
          <span className="tabular">
            {formatSize(w, h)?.replace(" cm", "")}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )
      },
    },
    {
      id: "orientation",
      header: COLUMN_LABELS.orientation,
      cell: ({ row }) => formatOrientation(row.original.orientation) ?? <Muted />,
    },
    {
      id: "stoneType",
      header: COLUMN_LABELS.stoneType,
      cell: ({ row }) => {
        const slug = row.original.stone_type
        return slug ? (lookups.stoneTypes[slug] ?? slug) : <Muted />
      },
    },
    {
      id: "note",
      header: COLUMN_LABELS.note,
      cell: ({ row }) =>
        row.original.note ? (
          <span className="line-clamp-1 max-w-64" title={row.original.note}>
            {row.original.note}
          </span>
        ) : (
          <Muted />
        ),
    },
    {
      id: "postedAt",
      header: COLUMN_LABELS.postedAt,
      cell: ({ row }) => <span className="tabular">{formatPostedAt(row.original.posted_at)}</span>,
    },
    {
      id: "createdBy",
      header: COLUMN_LABELS.createdBy,
      cell: ({ row }) => {
        const id = row.original.created_by
        return id ? (lookups.profiles[id] ?? <Muted />) : <Muted />
      },
    },
  ]
}

function Muted() {
  return <span className="text-muted-foreground">—</span>
}
