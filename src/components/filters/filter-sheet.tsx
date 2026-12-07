"use client"

import { SlidersHorizontalIcon } from "lucide-react"

import { FilterPanel } from "@/components/filters/filter-panel"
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
import { formatCount } from "@/lib/gallery/format"
import type { GalleryLookups } from "@/types/gallery"

type FilterSheetProps = {
  api: GalleryFiltersApi
  lookups: GalleryLookups
  total: number | null
}

/**
 * < lg: FilterPanel slides in from the left, "Bộ lọc (N)" trigger and a
 * "Xem N kết quả" footer (design.md §3). Results update live behind the sheet.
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
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
          <FilterPanel api={api} lookups={lookups} />
        </div>
        <SheetFooter className="flex-row gap-2 border-t pb-safe">
          {count > 0 && (
            <Button variant="ghost" size="lg" onClick={api.clearAll}>
              Xoá tất cả
            </Button>
          )}
          <SheetClose render={<Button size="lg" className="flex-1" />}>
            {total === null ? "Xem kết quả" : `Xem ${formatCount(total)} kết quả`}
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
