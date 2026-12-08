"use client"

import { FilterPanel } from "@/components/filters/filter-panel"
import { useFilterDraft, type FilterDraft } from "@/components/filters/use-filter-draft"
import type { GalleryFiltersApi } from "@/components/filters/use-gallery-filters"
import { Button } from "@/components/ui/button"
import { formatCount } from "@/lib/gallery/format"
import type { GalleryLookups } from "@/types/gallery"

/** "Xem 23 kết quả" for a draft; "Xem kết quả" while it is still being counted. */
export function applyLabel(draft: FilterDraft, appliedTotal: number | null): string {
  const n = draft.dirty ? draft.count : appliedTotal
  return n === null ? "Xem kết quả" : `Xem ${formatCount(n)} kết quả`
}

type FilterSidebarProps = {
  api: GalleryFiltersApi
  lookups: GalleryLookups
  onCollapse: () => void
}

/**
 * ≥ lg: the panel with a sticky "Làm mới · Xem N kết quả" bar, shown while something is
 * picked or changed. The library only changes when "Xem N kết quả" is pressed.
 */
export function FilterSidebar({ api, lookups, onCollapse }: FilterSidebarProps) {
  const draft = useFilterDraft(api)
  return (
    <div className="flex flex-col">
      <div className="px-4 py-3">
        <FilterPanel api={api} draft={draft} lookups={lookups} onCollapse={onCollapse} />
      </div>
      {(draft.dirty || draft.canReset) && (
        <div className="sticky bottom-0 flex gap-2 border-t bg-surface px-4 py-3">
          <Button variant="ghost" onClick={draft.reset} disabled={!draft.canReset}>
            Làm mới
          </Button>
          <Button className="flex-1" onClick={draft.apply} disabled={!draft.dirty}>
            {applyLabel(draft, null)}
          </Button>
        </div>
      )}
    </div>
  )
}
