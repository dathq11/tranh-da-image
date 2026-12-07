"use client"

import { RectangleHorizontalIcon, RectangleVerticalIcon, SquareIcon } from "lucide-react"

import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ORIENTATIONS, type Orientation } from "@/lib/filters/schema"

const OPTIONS = [
  { value: "all", label: "Tất cả", icon: null },
  { value: "ngang", label: "Ngang", icon: RectangleHorizontalIcon },
  { value: "doc", label: "Dọc", icon: RectangleVerticalIcon },
  { value: "vuong", label: "Vuông", icon: SquareIcon },
] as const

/** design.md §5.3: segmented Tất cả | Ngang | Dọc | Vuông. */
export function OrientationFilter({ value, setFilters }: { value: Orientation | null; setFilters: SetFilters }) {
  return (
    <ToggleGroup
      aria-label="Hướng"
      variant="outline"
      size="sm"
      spacing={0}
      value={[value ?? "all"]}
      onValueChange={(next) => {
        const picked = next[0]
        if (picked === undefined) return
        setFilters({ o: (ORIENTATIONS as readonly string[]).includes(picked) ? (picked as Orientation) : null })
      }}
      className="w-full"
    >
      {OPTIONS.map(({ value: option, label, icon: Icon }) => (
        <ToggleGroupItem key={option} value={option} className="flex-1 px-1">
          {Icon && <Icon aria-hidden />}
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
