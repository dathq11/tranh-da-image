"use client"

import { CalendarIcon } from "lucide-react"
import * as React from "react"
import type { DateRange } from "react-day-picker"
import { vi } from "react-day-picker/locale"

import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { DATE_PRESETS, DATE_PRESET_LABELS, type DatePreset, type GalleryFilters } from "@/lib/filters/schema"
import { formatPostedAt } from "@/lib/gallery/format"

type DateFilterProps = {
  filters: Pick<GalleryFilters, "d" | "from" | "to">
  setFilters: SetFilters
  today: string
}

/** Calendar days are local: build "yyyy-MM-dd" from local parts, not toISOString. */
function toDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function fromDay(day: string): Date {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** design.md §5.4: presets + a dd/MM/yyyy range picker. */
export function DateFilter({ filters, setFilters, today }: DateFilterProps) {
  const [open, setOpen] = React.useState(false)
  const range: DateRange | undefined = filters.from
    ? { from: fromDay(filters.from), to: filters.to ? fromDay(filters.to) : undefined }
    : undefined
  const custom = !filters.d && (filters.from || filters.to)
  const label = custom
    ? `${filters.from ? formatPostedAt(filters.from) : "…"} – ${filters.to ? formatPostedAt(filters.to) : "…"}`
    : "Chọn khoảng ngày"

  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        aria-label="Khoảng thời gian"
        variant="outline"
        size="sm"
        value={filters.d ? [filters.d] : []}
        onValueChange={(value) => {
          const next = value[0] as DatePreset | undefined
          setFilters({ d: next && (DATE_PRESETS as readonly string[]).includes(next) ? next : null, from: null, to: null })
        }}
        className="flex flex-wrap justify-start"
      >
        {DATE_PRESETS.map((preset) => (
          <ToggleGroupItem key={preset} value={preset} className="aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:[&_span]:text-primary-foreground/80">
            {DATE_PRESET_LABELS[preset]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className={custom ? "justify-start tabular" : "justify-start font-normal text-muted-foreground"}
            />
          }
        >
          <CalendarIcon aria-hidden />
          {label}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            locale={vi}
            numberOfMonths={1}
            selected={range}
            defaultMonth={range?.from ?? fromDay(today)}
            disabled={{ after: fromDay(today) }}
            onSelect={(next) => {
              setFilters({
                d: null,
                from: next?.from ? toDay(next.from) : null,
                to: next?.to ? toDay(next.to) : null,
              })
              if (next?.from && next.to && next.from.getTime() !== next.to.getTime()) setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
