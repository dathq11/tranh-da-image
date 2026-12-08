"use client"

import type { GallerySelection } from "@/components/selection/use-gallery-selection"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

type GridSelectAllProps = Pick<GallerySelection, "headerState" | "toggleAllVisible"> & {
  /** Images loaded so far (infinite scroll), the ones "select all" can reach. */
  loaded: number
  total: number
}

/**
 * Grid view's counterpart of the Table header checkbox: selects every image loaded so far.
 * When more remain on the server, the label says how many it covers.
 */
export function GridSelectAll({ headerState, toggleAllVisible, loaded, total }: GridSelectAllProps) {
  const partial = loaded < total
  return (
    <Label className="h-10 cursor-pointer gap-2 rounded-md border bg-surface px-3 text-sm font-normal">
      <Checkbox
        checked={headerState === "all"}
        indeterminate={headerState === "some"}
        onCheckedChange={toggleAllVisible}
      />
      {headerState === "all" ? "Bỏ chọn tất cả" : "Chọn tất cả"}
      {partial && <span className="text-muted-foreground tabular">({loaded} ảnh đã tải)</span>}
    </Label>
  )
}
