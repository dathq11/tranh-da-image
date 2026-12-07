"use client"

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react"
import * as React from "react"

import {
  COLUMN_LABELS,
  SELECT_COLUMN_ID,
  SORTABLE_COLUMNS,
  buildColumns,
  sortDirectionFor,
} from "@/components/gallery/image-table-columns"
import { TableSelectionContext } from "@/components/gallery/table-selection"
import type { GallerySelection } from "@/components/selection/use-gallery-selection"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TABLE_COLUMN_IDS, type TableColumnId, type ViewPrefs } from "@/components/gallery/use-view-prefs"
import type { SortValue } from "@/lib/filters/schema"
import { cn } from "@/lib/utils"
import type { GalleryImage, GalleryLookups } from "@/types/gallery"

/** design.md §4.2 row heights: Gọn 40px / Thường 56px. */
const ROW_HEIGHT: Record<ViewPrefs["density"], number> = { compact: 40, normal: 56 }
const PREFETCH_ROWS = 20
const SELECTION_BAR_ROOM = 80

type ImageTableProps = {
  images: GalleryImage[]
  lookups: GalleryLookups
  sort: SortValue
  onSortChange: (sort: SortValue) => void
  density: ViewPrefs["density"]
  hiddenColumns: TableColumnId[]
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
  /** Query string appended to detail links ("" or "?colors=…"). */
  detailQuery: string
  selection: Pick<GallerySelection, "selection" | "headerState" | "select" | "toggleAllVisible">
}

/** Sticky-left columns (chọn, Ảnh, Mã) so rows stay identifiable when scrolling sideways. */
const STICKY_CLASS: Partial<Record<TableColumnId | typeof SELECT_COLUMN_ID, string>> = {
  select: "sticky left-0 z-10 w-10 min-w-10 pr-0",
  thumb: "sticky left-10 z-10 w-16 min-w-16",
  code: "sticky left-26 z-10 border-r",
}

const stickyClass = (id: string) => (id === SELECT_COLUMN_ID || isColumnId(id) ? STICKY_CLASS[id] : undefined)

function isColumnId(id: string): id is TableColumnId {
  return (TABLE_COLUMN_IDS as readonly string[]).includes(id)
}

export function ImageTable({
  images,
  lookups,
  sort,
  onSortChange,
  density,
  hiddenColumns,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  detailQuery,
  selection,
}: ImageTableProps) {
  const columns = React.useMemo(() => buildColumns(lookups, detailQuery), [lookups, detailQuery])
  const columnVisibility = React.useMemo<VisibilityState>(
    () => Object.fromEntries(hiddenColumns.map((id) => [id, false])),
    [hiddenColumns]
  )

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is not React Compiler aware; this component is not compiled.
  const table = useReactTable({
    data: images,
    columns,
    state: { columnVisibility },
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
    manualSorting: true,
  })

  const scrollRef = React.useRef<HTMLDivElement>(null)
  const rows = table.getRowModel().rows
  const rowHeight = ROW_HEIGHT[density]

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  })

  React.useEffect(() => {
    virtualizer.measure()
  }, [virtualizer, rowHeight])

  const virtualRows = virtualizer.getVirtualItems()
  const lastIndex = virtualRows.at(-1)?.index ?? -1

  React.useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && lastIndex >= rows.length - PREFETCH_ROWS) onLoadMore()
  }, [hasNextPage, isFetchingNextPage, lastIndex, rows.length, onLoadMore])

  const paddingTop = virtualRows[0]?.start ?? 0
  // While selecting, leave room so the floating SelectionBar never hides the last rows.
  const paddingBottom =
    virtualizer.getTotalSize() - (virtualRows.at(-1)?.end ?? 0) + (selection.selection.size > 0 ? SELECTION_BAR_ROOM : 0)
  const visibleColumnCount = table.getVisibleLeafColumns().length

  return (
    <TableSelectionContext value={selection}>
    <Table
      containerRef={scrollRef}
      containerClassName="h-gallery-table overflow-auto rounded-md border bg-surface"
      containerProps={{ tabIndex: 0, "aria-label": "Bảng ảnh, cuộn để xem thêm" }}
      data-density={density}
      aria-rowcount={rows.length}
      className="group/table min-w-max border-separate border-spacing-0"
      onMouseDown={(event) => {
        if (event.shiftKey) event.preventDefault()
      }}
    >
      <TableHeader className="sticky top-0 z-20 bg-surface">
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id} className="hover:bg-transparent">
            {group.headers.map((header) => {
              const id = header.column.id
              const columnId = isColumnId(id) ? id : null
              const nextSort = columnId ? SORTABLE_COLUMNS[columnId] : undefined
              const direction = columnId ? sortDirectionFor(columnId, sort) : null
              return (
                <TableHead
                  key={header.id}
                  scope="col"
                  aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
                  className={cn(
                    "border-b bg-surface px-3 text-xs text-muted-foreground",
                    stickyClass(id)
                  )}
                >
                  {nextSort && columnId ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSortChange(nextSort(sort))}
                      className={cn("-mx-2 text-xs text-muted-foreground", direction && "text-foreground")}
                    >
                      {COLUMN_LABELS[columnId]}
                      {direction === "asc" ? (
                        <ArrowUpIcon aria-hidden />
                      ) : direction === "desc" ? (
                        <ArrowDownIcon aria-hidden />
                      ) : (
                        <ArrowUpDownIcon aria-hidden className="opacity-50" />
                      )}
                    </Button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {paddingTop > 0 && (
          <TableRow aria-hidden className="border-0 hover:bg-transparent">
            <TableCell colSpan={visibleColumnCount} className="p-0" style={{ height: paddingTop }} />
          </TableRow>
        )}
        {virtualRows.map((virtualRow) => {
          const row = rows[virtualRow.index]
          if (!row) return null
          const selected = selection.selection.has(row.id)
          return (
            <TableRow
              key={row.id}
              data-state={selected ? "selected" : undefined}
              aria-rowindex={virtualRow.index + 1}
              className="group/row border-0 hover:bg-transparent"
              style={{ height: rowHeight }}
            >
              {row.getVisibleCells().map((cell) => {
                const id = cell.column.id
                return (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "border-b bg-surface px-3 transition-colors group-hover/row:bg-surface-muted",
                      stickyClass(id),
                      selected && "bg-surface-selected group-hover/row:bg-surface-selected"
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                )
              })}
            </TableRow>
          )
        })}
        {paddingBottom > 0 && (
          <TableRow aria-hidden className="border-0 hover:bg-transparent">
            <TableCell colSpan={visibleColumnCount} className="p-0" style={{ height: paddingBottom }} />
          </TableRow>
        )}
      </TableBody>
      {isFetchingNextPage && (
        <TableCaption className="sticky left-0 py-3 text-xs">
          <Spinner className="mr-2 inline" /> Đang tải thêm…
        </TableCaption>
      )}
    </Table>
    </TableSelectionContext>
  )
}
