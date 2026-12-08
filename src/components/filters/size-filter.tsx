"use client"

import { ChevronDownIcon } from "lucide-react"
import * as React from "react"

import type { SizePreset } from "@/components/filters/use-filter-facets"
import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatSizeTarget } from "@/lib/filters/describe"
import {
  SIZE_MAX_CM,
  TOLERANCES,
  parseSizeTarget,
  serializeSizeTarget,
  type GalleryFilters,
  type Tolerance,
} from "@/lib/filters/schema"
import { formatCount } from "@/lib/gallery/format"

type SizeFilterProps = {
  filters: Pick<GalleryFilters, "kt" | "tol" | "rot" | "wmin" | "wmax" | "hmin" | "hmax">
  setFilters: SetFilters
  presets: SizePreset[]
}

type BoundKey = "wmin" | "wmax" | "hmin" | "hmax"

/**
 * design.md §5.2: preset chips with counts up front; W/H ranges, tolerance and
 * rotation sit behind "Tuỳ chỉnh", which opens by itself when any of them is set.
 */
export function SizeFilter({ filters, setFilters, presets }: SizeFilterProps) {
  const selected = filters.kt.map(serializeSizeTarget)
  // Selected sizes stay visible even if they are no longer in the top 8.
  const chips = [
    ...presets.map((preset) => ({ key: serializeSizeTarget(preset), target: preset, count: preset.count as number | null })),
    ...filters.kt
      .filter((target) => !presets.some((p) => p.w === target.w && p.h === target.h))
      .map((target) => ({ key: serializeSizeTarget(target), target, count: null })),
  ]

  const customised =
    filters.tol !== 0 || !filters.rot || [filters.wmin, filters.wmax, filters.hmin, filters.hmax].some((v) => v !== null)
  // Opens by itself when a shared link already carries these values.
  const [moreOpen, setMoreOpen] = React.useState(customised)

  return (
    <div className="flex flex-col gap-2">
      {chips.length > 0 && (
        <ToggleGroup
          aria-label="Kích thước phổ biến"
          multiple
          variant="outline"
          size="sm"
          value={selected}
          onValueChange={(values) => {
            const kt = values.flatMap((value) => parseSizeTarget(String(value)) ?? [])
            setFilters({ kt: kt.length > 0 ? kt : null })
          }}
          className="flex flex-wrap justify-start"
        >
          {chips.map(({ key, target, count }) => (
            <ToggleGroupItem key={key} value={key} className="h-7 gap-0.5 px-2 text-xs tabular">
              {formatSizeTarget(target)}
              {count !== null && <span className="text-muted-foreground">({formatCount(count)})</span>}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
        <CollapsibleTrigger
          className="group/more flex items-center gap-1 rounded-sm text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Tuỳ chỉnh: rộng, cao, sai số
          <ChevronDownIcon aria-hidden className="size-3.5 transition-transform group-data-[panel-open]/more:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-3 pt-2">
          <div className="flex flex-col gap-2">
            <RangeRow label="Rộng" minKey="wmin" maxKey="wmax" filters={filters} setFilters={setFilters} />
            <RangeRow label="Cao" minKey="hmin" maxKey="hmax" filters={filters} setFilters={setFilters} />
          </div>

          <div className="flex flex-col gap-2">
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
                <ToggleGroupItem key={tolerance} value={String(tolerance)} className="flex-auto px-1.5 text-xs tabular">
                  {tolerance === 0 ? "Chính xác" : `±${tolerance}`}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <Field orientation="horizontal">
            <Checkbox
              id="size-rotate"
              checked={filters.rot}
              onCheckedChange={(checked) => setFilters({ rot: checked ? null : false })}
            />
            <FieldLabel htmlFor="size-rotate" className="font-normal">
              Tính cả khi xoay (R×C ↔ C×R)
            </FieldLabel>
          </Field>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

type RangeRowProps = {
  label: string
  minKey: BoundKey
  maxKey: BoundKey
  filters: Pick<GalleryFilters, BoundKey>
  setFilters: SetFilters
}

function RangeRow({ label, minKey, maxKey, filters, setFilters }: RangeRowProps) {
  return (
    <div className="grid grid-cols-[3rem_1fr_auto_1fr_auto] items-center gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <BoundInput label={`${label} tối thiểu`} value={filters[minKey]} onCommit={(v) => setFilters({ [minKey]: v })} />
      <span aria-hidden className="text-muted-foreground">–</span>
      <BoundInput label={`${label} tối đa`} value={filters[maxKey]} onCommit={(v) => setFilters({ [maxKey]: v })} />
      <span className="text-xs text-muted-foreground">cm</span>
    </div>
  )
}

/**
 * Uncontrolled number input committed on blur / Enter; it remounts (via key) when the
 * URL value changes elsewhere, e.g. a chip is removed.
 */
function BoundInput({ label, value, onCommit }: { label: string; value: number | null; onCommit: (v: number | null) => void }) {
  return (
    <Input
      key={value ?? "empty"}
      type="number"
      inputMode="decimal"
      min={0}
      max={SIZE_MAX_CM}
      step="any"
      aria-label={label}
      placeholder={label.endsWith("thiểu") ? "Từ" : "Đến"}
      defaultValue={value ?? ""}
      className="h-9 tabular"
      onBlur={(event) => {
        const raw = event.currentTarget.value.trim()
        const parsed = raw === "" ? null : Number(raw)
        const next = parsed !== null && Number.isFinite(parsed) && parsed >= 0 && parsed <= SIZE_MAX_CM ? parsed : null
        if (next !== value) onCommit(next)
        else event.currentTarget.value = value === null ? "" : String(value)
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur()
      }}
    />
  )
}
