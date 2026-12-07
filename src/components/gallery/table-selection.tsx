"use client"

import * as React from "react"

import { isRangeEvent } from "@/components/gallery/image-card"
import type { GallerySelection } from "@/components/selection/use-gallery-selection"
import { Checkbox } from "@/components/ui/checkbox"
import type { GalleryImage } from "@/types/gallery"

type TableSelection = Pick<GallerySelection, "selection" | "headerState" | "select" | "toggleAllVisible">

/**
 * Selection reaches the TanStack cells through context so the column definitions stay
 * memoised while the checked state changes.
 */
export const TableSelectionContext = React.createContext<TableSelection | null>(null)

function useTableSelection(): TableSelection {
  const value = React.use(TableSelectionContext)
  if (!value) throw new Error("TableSelectionContext is missing")
  return value
}

export function SelectAllHeader() {
  const { headerState, toggleAllVisible } = useTableSelection()
  return (
    <Checkbox
      checked={headerState === "all"}
      indeterminate={headerState === "some"}
      onCheckedChange={toggleAllVisible}
      aria-label={headerState === "all" ? "Bỏ chọn các ảnh đang hiển thị" : "Chọn tất cả ảnh đã tải"}
    />
  )
}

export function SelectRowCell({ image }: { image: GalleryImage }) {
  const { selection, select } = useTableSelection()
  return (
    <Checkbox
      checked={selection.has(image.id)}
      onCheckedChange={(_, details) => select({ id: image.id, code: image.code }, { range: isRangeEvent(details.event) })}
      aria-label={`Chọn ảnh ${image.code}`}
    />
  )
}
