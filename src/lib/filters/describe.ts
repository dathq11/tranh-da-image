import {
  DATE_PRESET_LABELS,
  type FilterGroup,
  type GalleryFilters,
  type SizeTarget,
} from "@/lib/filters/schema"
import { formatPostedAt } from "@/lib/gallery/format"

const numberFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })
const n = (value: number) => numberFormatter.format(value)

export type FilterLabelLookups = {
  colorNames: Record<string, string>
  stoneTypeNames: Record<string, string>
}

function bound(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null) return min === max ? n(min) : `${n(Math.min(min, max))}–${n(Math.max(min, max))}`
  if (min !== null) return `≥ ${n(min)}`
  if (max !== null) return `≤ ${n(max)}`
  return null
}

export function formatSizeTarget({ w, h }: SizeTarget): string {
  return `${n(w)}×${n(h)}`
}

function list(values: string[], names: Record<string, string> = {}, max = 2): string {
  const labels = values.map((value) => names[value] ?? value)
  return labels.length > max ? `${labels.slice(0, max).join(", ")} +${labels.length - max}` : labels.join(", ")
}

/** Chip text for an active filter group (design.md §5: `Màu: Xám, Trắng` `KT: 120×240 ±5`). */
export function describeGroup(group: FilterGroup, filters: GalleryFilters, lookups: FilterLabelLookups): string {
  switch (group) {
    case "q":
      return `“${filters.q.trim()}”`
    case "colors":
      return `Màu${filters.cm === "all" && filters.colors.length > 1 ? " (tất cả)" : ""}: ${list(filters.colors, lookups.colorNames)}`
    case "size":
      return `KT: ${list(filters.kt.map(formatSizeTarget))}`
    case "range": {
      const w = bound(filters.wmin, filters.wmax)
      const h = bound(filters.hmin, filters.hmax)
      return `${[w && `Rộng ${w}`, h && `Cao ${h}`].filter(Boolean).join(", ")} cm`
    }
    case "date": {
      if (filters.d) return DATE_PRESET_LABELS[filters.d]
      const from = filters.from ? formatPostedAt(filters.from) : null
      const to = filters.to ? formatPostedAt(filters.to) : null
      if (from && to) return `${from} – ${to}`
      return from ? `Từ ${from}` : `Đến ${to ?? ""}`
    }
    case "type":
      return `Loại: ${list(filters.type, lookups.stoneTypeNames)}`
    case "nosize":
      return "Chưa có kích thước"
    case "nocolor":
      return "Chưa gắn màu"
  }
}
