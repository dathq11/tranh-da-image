"use client"

import { PlusIcon } from "lucide-react"
import * as React from "react"

import type { SizePreset } from "@/components/filters/use-filter-facets"
import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatSizeTarget } from "@/lib/filters/describe"
import {
  SIZE_MAX_CM,
  SIZE_MIN_CM,
  parseSizeTarget,
  serializeSizeTarget,
  type GalleryFilters,
  type SizeTarget,
} from "@/lib/filters/schema"
import { formatCount } from "@/lib/gallery/format"

type SizeFilterProps = {
  filters: Pick<GalleryFilters, "kt" | "nosize" | "wmin" | "wmax" | "hmin" | "hmax">
  setFilters: SetFilters
  presets: SizePreset[]
}

type Mode = "exact" | "range"
type BoundKey = "wmin" | "wmax" | "hmin" | "hmax"

const NO_SIZE = "nosize"
const ACTIVE =
  "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:[&_span]:text-primary-foreground/80"

/** "120,5" or "120.5" → 120.5; anything else → null. */
function parseCm(raw: string): number | null {
  const trimmed = raw.trim().replace(",", ".")
  if (trimmed === "") return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

/**
 * design.md §5.2: "Chính xác" = preset chips + typed Rộng × Cao; "Trong khoảng" = Rộng/Cao
 * from–to. Both always match either orientation. Switching mode clears the other mode,
 * so no hidden size filter is left behind.
 */
export function SizeFilter({ filters, setFilters, presets }: SizeFilterProps) {
  const rangeActive = [filters.wmin, filters.wmax, filters.hmin, filters.hmax].some((v) => v !== null)
  const [mode, setMode] = React.useState<Mode>(rangeActive ? "range" : "exact")
  // A shared link with a range opens straight on "Trong khoảng".
  if (rangeActive && mode !== "range") setMode("range")

  function changeMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    if (next === "range") setFilters({ kt: null, nosize: null })
    else setFilters({ wmin: null, wmax: null, hmin: null, hmax: null })
  }

  return (
    <div className="flex flex-col gap-3">
      <ToggleGroup
        aria-label="Cách tìm kích thước"
        variant="outline"
        size="sm"
        spacing={0}
        value={[mode]}
        onValueChange={(value) => {
          const next = value[0] as Mode | undefined
          if (next) changeMode(next)
        }}
        className="w-full"
      >
        <ToggleGroupItem value="exact" className={`flex-1 text-xs ${ACTIVE}`}>
          Chính xác
        </ToggleGroupItem>
        <ToggleGroupItem value="range" className={`flex-1 text-xs ${ACTIVE}`}>
          Trong khoảng
        </ToggleGroupItem>
      </ToggleGroup>

      {mode === "exact" ? (
        <ExactSizes filters={filters} setFilters={setFilters} presets={presets} />
      ) : (
        <div className="flex flex-col gap-2">
          <RangeRow label="Rộng" minKey="wmin" maxKey="wmax" filters={filters} setFilters={setFilters} />
          <RangeRow label="Cao" minKey="hmin" maxKey="hmax" filters={filters} setFilters={setFilters} />
          <p className="text-xs text-muted-foreground">Bỏ trống một ô nếu không giới hạn. Tìm cả khi ảnh xoay ngang/dọc.</p>
        </div>
      )}
    </div>
  )
}

function ExactSizes({ filters, setFilters, presets }: SizeFilterProps) {
  const selected = [...filters.kt.map(serializeSizeTarget), ...(filters.nosize ? [NO_SIZE] : [])]
  // Typed and shared sizes stay visible as chips even if they are not in the top 8.
  const chips = [
    ...presets.map((preset) => ({ key: serializeSizeTarget(preset), target: preset, count: preset.count as number | null })),
    ...filters.kt
      .filter((target) => !presets.some((p) => p.w === target.w && p.h === target.h))
      .map((target) => ({ key: serializeSizeTarget(target), target, count: null })),
  ]

  function add(target: SizeTarget) {
    const key = serializeSizeTarget(target)
    if (filters.kt.some((t) => serializeSizeTarget(t) === key)) return
    setFilters({ kt: [...filters.kt, target] })
  }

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
          <ToggleGroupItem key={key} value={key} className={`h-7 gap-0.5 px-2 text-xs tabular ${ACTIVE}`}>
            {formatSizeTarget(target)}
            {count !== null && <span className="text-muted-foreground">({formatCount(count)})</span>}
          </ToggleGroupItem>
        ))}
        <ToggleGroupItem value={NO_SIZE} className={`h-7 gap-0.5 border-dashed px-2 text-xs aria-pressed:border-solid ${ACTIVE}`}>
          Chưa có kích thước
        </ToggleGroupItem>
      </ToggleGroup>
      <AddExactSize onAdd={add} />
    </div>
  )
}

/** Rộng × Cao typed by hand; added as one more chip. */
function AddExactSize({ onAdd }: { onAdd: (target: SizeTarget) => void }) {
  const [w, setW] = React.useState("")
  const [h, setH] = React.useState("")
  const width = parseCm(w)
  const height = parseCm(h)
  const inRange = (v: number | null) => v !== null && v >= SIZE_MIN_CM && v <= SIZE_MAX_CM
  const valid = inRange(width) && inRange(height)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!valid || width === null || height === null) return
    onAdd({ w: Math.round(width * 10) / 10, h: Math.round(height * 10) / 10 })
    setW("")
    setH("")
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-1.5">
      <SizeInput label="Rộng" value={w} onChange={setW} />
      <span aria-hidden className="text-xs text-muted-foreground">×</span>
      <SizeInput label="Cao" value={h} onChange={setH} />
      <Button type="submit" variant="outline" size="sm" disabled={!valid} aria-label="Thêm kích thước">
        <PlusIcon aria-hidden />
        Thêm
      </Button>
    </form>
  )
}

function SizeInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Input
      inputMode="decimal"
      enterKeyHint="done"
      aria-label={`${label} (cm)`}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 min-w-0 tabular"
    />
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
    <div className="grid grid-cols-[2.5rem_1fr_auto_1fr_auto] items-center gap-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <BoundInput label={`${label} từ`} placeholder="Từ" value={filters[minKey]} onCommit={(v) => setFilters({ [minKey]: v })} />
      <span aria-hidden className="text-muted-foreground">–</span>
      <BoundInput label={`${label} đến`} placeholder="Đến" value={filters[maxKey]} onCommit={(v) => setFilters({ [maxKey]: v })} />
      <span className="text-xs text-muted-foreground">cm</span>
    </div>
  )
}

/**
 * Committed on blur / Enter (not per keystroke, so typing "120" doesn't query 1, 12, 120).
 * Remounts via `key` when the URL value changes elsewhere, e.g. its chip is removed.
 */
function BoundInput({
  label,
  placeholder,
  value,
  onCommit,
}: {
  label: string
  placeholder: string
  value: number | null
  onCommit: (v: number | null) => void
}) {
  return (
    <Input
      key={value ?? "empty"}
      inputMode="decimal"
      enterKeyHint="done"
      aria-label={`${label} (cm)`}
      placeholder={placeholder}
      defaultValue={value ?? ""}
      className="h-8 min-w-0 tabular"
      onBlur={(event) => {
        const parsed = parseCm(event.currentTarget.value)
        const next = parsed !== null && parsed >= 0 && parsed <= SIZE_MAX_CM ? parsed : null
        if (next !== value) onCommit(next)
        else event.currentTarget.value = value === null ? "" : String(value)
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur()
      }}
    />
  )
}
