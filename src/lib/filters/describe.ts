import {
  DATE_PRESET_LABELS,
  type FilterGroup,
  type GalleryFilters,
  type SizeTarget,
} from "@/lib/filters/schema"
import { ORIENTATION_LABELS, formatPostedAt } from "@/lib/gallery/format"

const numberFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })
const n = (value: number) => numberFormatter.format(value)

export type FilterLabelLookups = {
  colorNames: Record<string, string>
  stoneTypeNames: Record<string, string>
}

export function formatSizeTarget({ w, h }: SizeTarget): string {
  return `${n(w)}×${n(h)}`
}

function list(values: string[], names: Record<string, string> = {}, max = 2): string {
  const labels = values.map((value) => names[value] ?? value)
  return labels.length > max ? `${labels.slice(0, max).join(", ")} +${labels.length - max}` : labels.join(", ")
}

function bound(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null) return `${n(min)}–${n(max)}`
  if (min !== null) return `≥ ${n(min)}`
  if (max !== null) return `≤ ${n(max)}`
  return null
}

/** Chip text for an active filter group (design.md §5: `Màu: Xám, Trắng` `KT: 120×240 ±5`). */
export function describeGroup(group: FilterGroup, filters: GalleryFilters, lookups: FilterLabelLookups): string {
  switch (group) {
    case "q":
      return `“${filters.q.trim()}”`
    case "colors":
      return `Màu${filters.cm === "all" && filters.colors.length > 1 ? " (tất cả)" : ""}: ${list(filters.colors, lookups.colorNames)}`
    case "size": {
      const tolerance = filters.tol > 0 ? ` ±${filters.tol}` : ""
      return `KT: ${list(filters.kt.map(formatSizeTarget))}${tolerance}`
    }
    case "range": {
      const parts = [
        bound(filters.wmin, filters.wmax) && `Rộng ${bound(filters.wmin, filters.wmax)}`,
        bound(filters.hmin, filters.hmax) && `Cao ${bound(filters.hmin, filters.hmax)}`,
      ].filter(Boolean)
      return `${parts.join(", ")} cm`
    }
    case "o":
      return filters.o ? (ORIENTATION_LABELS[filters.o] ?? filters.o) : ""
    case "date": {
      if (filters.d) return DATE_PRESET_LABELS[filters.d]
      const from = filters.from ? formatPostedAt(filters.from) : null
      const to = filters.to ? formatPostedAt(filters.to) : null
      if (from && to) return `${from} – ${to}`
      return from ? `Từ ${from}` : `Đến ${to ?? ""}`
    }
    case "type":
      return `Loại: ${list(filters.type, lookups.stoneTypeNames)}`
    case "tags":
      return `Tag: ${list(filters.tags)}`
    case "nosize":
      return "Chưa có kích thước"
    case "nocolor":
      return "Chưa gắn màu"
  }
}
