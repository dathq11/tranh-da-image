"use client"

import { SlidersHorizontalIcon } from "lucide-react"

import { FilterPanel } from "@/components/filters/filter-panel"
import { applyLabel } from "@/components/filters/filter-sidebar"
import { useFilterDraft } from "@/components/filters/use-filter-draft"
import type { GalleryFiltersApi } from "@/components/filters/use-gallery-filters"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { GalleryLookups } from "@/types/gallery"

type FilterSheetProps = {
  api: GalleryFiltersApi
  lookups: GalleryLookups
  total: number | null
}

/**
 * < lg: FilterPanel slides in from the left, "Bộ lọc (N)" trigger and a
 * "Xem N kết quả" footer (design.md §3). Picks only apply when that button is pressed;
 * closing the sheet another way drops them.
 */
export function FilterSheet({ api, lookups, total }: FilterSheetProps) {
  const count = api.groups.length

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="lg" className="bg-surface lg:hidden" />}>
        <SlidersHorizontalIcon aria-hidden />
        Bộ lọc{count > 0 && <span className="tabular">({count})</span>}
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[min(22rem,90vw)] flex-col gap-0 p-0">
        <SheetHeader className="border-b">
          <SheetTitle>Bộ lọc</SheetTitle>
          <SheetDescription className="sr-only">Lọc ảnh theo màu, kích thước, ngày đăng…</SheetDescription>
        </SheetHeader>
        <SheetBody api={api} lookups={lookups} total={total} />
      </SheetContent>
    </Sheet>
  )
}

/** Lives inside the sheet popup, so an unapplied draft is dropped when the sheet closes. */
function SheetBody({ api, lookups, total }: FilterSheetProps) {
  const draft = useFilterDraft(api)
  return (
    <>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        <FilterPanel api={api} draft={draft} lookups={lookups} />
      </div>
      <SheetFooter className="flex-row gap-2 border-t pb-safe">
        {(draft.groups.length > 0 || api.groups.length > 0) && (
          <Button variant="ghost" size="lg" onClick={draft.clearAll}>
            Xoá tất cả
          </Button>
        )}
        <SheetClose render={<Button size="lg" className="flex-1" />} onClick={draft.apply}>
          {applyLabel(draft, total)}
        </SheetClose>
      </SheetFooter>
    </>
  )
}
