"use client"

import { SearchXIcon } from "lucide-react"

import type { GalleryFiltersApi } from "@/components/filters/use-gallery-filters"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { describeGroup, type FilterLabelLookups } from "@/lib/filters/describe"

/** design.md §4: list what's applied and offer the loosening steps that usually help. */
export function NoResults({ api, labels }: { api: GalleryFiltersApi; labels: FilterLabelLookups }) {
  const { filters, setFilters, groups, clearGroup, clearAll } = api
  const sizeActive = groups.includes("size")

  return (
    <Empty className="border bg-surface">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Không tìm thấy ảnh phù hợp</EmptyTitle>
        <EmptyDescription>
          {groups.length > 0
            ? `Đang lọc: ${groups.map((group) => describeGroup(group, filters, labels)).join(" · ")}`
            : "Thư viện chưa có ảnh khớp."}
        </EmptyDescription>
      </EmptyHeader>
      {groups.length > 0 && (
        <EmptyContent className="flex-row flex-wrap justify-center">
          {sizeActive && filters.tol < 10 && (
            <Button variant="outline" onClick={() => setFilters({ tol: 10, rot: null })}>
              Nới sai số kích thước lên ±10cm
            </Button>
          )}
          {groups.includes("colors") && (
            <Button variant="outline" onClick={() => clearGroup("colors")}>
              Xoá bộ lọc màu
            </Button>
          )}
          <Button onClick={clearAll}>Xoá tất cả bộ lọc</Button>
        </EmptyContent>
      )}
    </Empty>
  )
}
