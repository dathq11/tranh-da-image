"use client"

import type { SizePreset } from "@/components/filters/use-filter-facets"
import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatSizeTarget } from "@/lib/filters/describe"
import {
  TOLERANCES,
  parseSizeTarget,
  serializeSizeTarget,
  type GalleryFilters,
  type Tolerance,
} from "@/lib/filters/schema"
import { formatCount } from "@/lib/gallery/format"

type SizeFilterProps = {
  filters: Pick<GalleryFilters, "kt" | "tol" | "nosize">
  setFilters: SetFilters
  presets: SizePreset[]
}

const NO_SIZE = "nosize"

/** design.md §5.2: preset chips with counts; tolerance appears once a size is picked; both orientations always match. */
export function SizeFilter({ filters, setFilters, presets }: SizeFilterProps) {
  const selected = [...filters.kt.map(serializeSizeTarget), ...(filters.nosize ? [NO_SIZE] : [])]
  // Selected sizes stay visible even if they are no longer in the top 8.
  const chips = [
    ...presets.map((preset) => ({ key: serializeSizeTarget(preset), target: preset, count: preset.count as number | null })),
    ...filters.kt
      .filter((target) => !presets.some((p) => p.w === target.w && p.h === target.h))
      .map((target) => ({ key: serializeSizeTarget(target), target, count: null })),
  ]

  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        aria-label="Kích thước phổ biến"
        multiple
        variant="outline"
        size="sm"
        value={selected}
        onValueChange={(values) => {
          const kt = values.flatMap((value) => parseSizeTarget(String(value)) ?? [])
          setFilters({ kt: kt.length > 0 ? kt : null, nosize: values.includes(NO_SIZE) || null })
        }}
        className="flex flex-wrap justify-start"
      >
        {chips.map(({ key, target, count }) => (
          <ToggleGroupItem key={key} value={key} className="h-7 gap-0.5 px-2 text-xs tabular aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:[&_span]:text-primary-foreground/80">
            {formatSizeTarget(target)}
            {count !== null && <span className="text-muted-foreground">({formatCount(count)})</span>}
          </ToggleGroupItem>
        ))}
        <ToggleGroupItem value={NO_SIZE} className="h-7 gap-0.5 border-dashed px-2 text-xs aria-pressed:border-solid aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:[&_span]:text-primary-foreground/80">
          Chưa có kích thước
        </ToggleGroupItem>
      </ToggleGroup>

      {filters.kt.length > 0 && (
        <div className="flex flex-col gap-2 pt-1">
          <p className="text-xs text-muted-foreground" id="size-tolerance">
            Sai số
          </p>
          <ToggleGroup
            aria-labelledby="size-tolerance"
            variant="outline"
            size="sm"
            spacing={0}
            value={[String(filters.tol)]}
            onValueChange={(value) => {
              const next = Number(value[0]) as Tolerance
              if ((TOLERANCES as readonly number[]).includes(next)) setFilters({ tol: next === 0 ? null : next })
            }}
            className="w-full"
          >
            {TOLERANCES.map((tolerance) => (
              <ToggleGroupItem key={tolerance} value={String(tolerance)} className="flex-auto px-1.5 text-xs tabular aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:[&_span]:text-primary-foreground/80">
                {tolerance === 0 ? "Chính xác" : `±${tolerance}`}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}
    </div>
  )
}
