"use client"

import { XIcon } from "lucide-react"

import type { GalleryFiltersApi } from "@/components/filters/use-gallery-filters"
import { Button } from "@/components/ui/button"
import { describeGroup, type FilterLabelLookups } from "@/lib/filters/describe"

/** design.md §5: `Màu: Xám, Trắng ✕` `KT: 120×240 ±5 ✕` `30 ngày ✕` · Xoá tất cả. */
export function ActiveFilterChips({ api, labels }: { api: GalleryFiltersApi; labels: FilterLabelLookups }) {
  const { groups, filters, clearGroup, clearAll } = api
  if (groups.length === 0) return null

  return (
    <ul aria-label="Bộ lọc đang áp dụng" className="flex flex-wrap items-center gap-1.5">
      {groups.map((group) => {
        const text = describeGroup(group, filters, labels)
        return (
          <li key={group}>
            <Button
              variant="secondary"
              size="sm"
              className="max-w-72 gap-1 rounded-full pr-2"
              onClick={() => clearGroup(group)}
              aria-label={`Bỏ lọc ${text}`}
            >
              <span className="truncate">{text}</span>
              <XIcon aria-hidden />
            </Button>
          </li>
        )
      })}
      <li>
        <Button variant="link" size="sm" onClick={clearAll}>
          Xoá tất cả
        </Button>
      </li>
    </ul>
  )
}
