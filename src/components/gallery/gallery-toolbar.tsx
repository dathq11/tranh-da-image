"use client"

import type * as React from "react"

import { Columns3Icon, LayoutGridIcon, Settings2Icon, TableIcon } from "lucide-react"

import { COLUMN_LABELS, LOCKED_COLUMNS } from "@/components/gallery/image-table-columns"
import { TABLE_COLUMN_IDS, type ViewPrefs } from "@/components/gallery/use-view-prefs"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SORT_LABELS, SORT_VALUES, type SortValue } from "@/lib/filters/schema"
import { formatCount } from "@/lib/gallery/format"
import { THUMB_SIZES, THUMB_SIZE_LABELS } from "@/lib/gallery/grid-layout"

const ACTIVE =
  "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90"

const SORT_ITEMS = SORT_VALUES.map((value) => ({ value, label: SORT_LABELS[value] }))

function isSortValue(value: unknown): value is SortValue {
  return typeof value === "string" && (SORT_VALUES as readonly string[]).includes(value)
}

type GalleryToolbarProps = {
  /** Left side, e.g. the "Bộ lọc (N)" button. */
  leading?: React.ReactNode
  sort: SortValue
  onSortChange: (sort: SortValue) => void
  prefs: ViewPrefs
  onPrefsChange: (patch: Partial<ViewPrefs>) => void
}

/**
 * design.md §3 toolbar, the filter/view row: Bộ lọc · Sắp xếp ▾ · [Lưới | Bảng] · view options.
 * The result count and "Chọn tất cả" sit on their own row below ({@link ResultBar}).
 */
export function GalleryToolbar({ leading, sort, onSortChange, prefs, onPrefsChange }: GalleryToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      {leading}

      {/* Phones: sort takes the room left on the row; wider screens push it right at its own width.
          Wrapped so Select's hidden input doesn't add another gap. */}
      <div className="min-w-0 flex-1 sm:flex sm:justify-end">
        <Select
          items={SORT_ITEMS}
          value={sort}
          onValueChange={(value) => {
            if (isSortValue(value)) onSortChange(value)
          }}
        >
          <SelectTrigger aria-label="Sắp xếp" className="h-10 w-full min-w-0 bg-surface sm:w-auto sm:min-w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <ToggleGroup
        aria-label="Chế độ xem"
        variant="outline"
        size="lg"
        spacing={0}
        value={[prefs.view]}
        onValueChange={(value) => {
          const next = value[0]
          if (next === "grid" || next === "table") onPrefsChange({ view: next })
        }}
        className="bg-surface"
      >
        <ToggleGroupItem value="grid" aria-label="Xem dạng lưới">
          <LayoutGridIcon aria-hidden />
          <span className="hidden sm:inline">Lưới</span>
        </ToggleGroupItem>
        <ToggleGroupItem value="table" aria-label="Xem dạng bảng">
          <TableIcon aria-hidden />
          <span className="hidden sm:inline">Bảng</span>
        </ToggleGroupItem>
      </ToggleGroup>

      {prefs.view === "grid" ? (
        <GridOptions prefs={prefs} onPrefsChange={onPrefsChange} />
      ) : (
        <TableOptions prefs={prefs} onPrefsChange={onPrefsChange} />
      )}
    </div>
  )
}

/** "61 ảnh" on the left, grid view's "Chọn tất cả" on the right. */
export function ResultBar({ total, selectAll }: { total: number; selectAll?: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="font-semibold text-foreground tabular">{formatCount(total)}</span> ảnh
      </p>
      {selectAll}
    </div>
  )
}

function GridOptions({ prefs, onPrefsChange }: Pick<GalleryToolbarProps, "prefs" | "onPrefsChange">) {
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="outline" size="icon-lg" className="bg-surface" aria-label="Tuỳ chọn hiển thị lưới" />}
      >
        <Settings2Icon aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-64 flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label id="thumb-size-label">Cỡ ảnh</Label>
          <ToggleGroup
            aria-labelledby="thumb-size-label"
            variant="outline"
            spacing={0}
            value={[prefs.thumbSize]}
            onValueChange={(value) => {
              const next = THUMB_SIZES.find((size) => size === value[0])
              if (next) onPrefsChange({ thumbSize: next })
            }}
            className="w-full"
          >
            {THUMB_SIZES.map((size) => (
              <ToggleGroupItem key={size} value={size} className={`flex-1 ${ACTIVE}`}>
                {THUMB_SIZE_LABELS[size]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="grid-fill">Lấp đầy ô</Label>
          <Switch
            id="grid-fill"
            checked={prefs.fill}
            onCheckedChange={(checked) => onPrefsChange({ fill: checked })}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

function TableOptions({ prefs, onPrefsChange }: Pick<GalleryToolbarProps, "prefs" | "onPrefsChange">) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="icon-lg" className="bg-surface" aria-label="Tuỳ chọn cột và mật độ" />}
      >
        <Columns3Icon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mật độ dòng</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={prefs.density}
            onValueChange={(value) => {
              if (value === "compact" || value === "normal") onPrefsChange({ density: value })
            }}
          >
            <DropdownMenuRadioItem value="compact">Gọn</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="normal">Thường</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Cột hiển thị</DropdownMenuLabel>
          {TABLE_COLUMN_IDS.filter((id) => !LOCKED_COLUMNS.includes(id)).map((id) => (
            <DropdownMenuCheckboxItem
              key={id}
              checked={!prefs.hiddenColumns.includes(id)}
              closeOnClick={false}
              onCheckedChange={(checked) =>
                onPrefsChange({
                  hiddenColumns: checked
                    ? prefs.hiddenColumns.filter((hidden) => hidden !== id)
                    : [...prefs.hiddenColumns, id],
                })
              }
            >
              {COLUMN_LABELS[id]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
