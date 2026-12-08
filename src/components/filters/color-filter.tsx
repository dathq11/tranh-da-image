"use client"

import { BanIcon, CheckIcon } from "lucide-react"

import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ColorMode, GalleryFilters } from "@/lib/filters/schema"
import type { ColorOption } from "@/types/gallery"

type ColorFilterProps = {
  filters: Pick<GalleryFilters, "colors" | "cm" | "nocolor">
  setFilters: SetFilters
  colors: ColorOption[]
}

/** design.md §5.1: compact swatches with names, multi-select; "any / all" only once 2+ colours are picked. */
export function ColorFilter({ filters, setFilters, colors }: ColorFilterProps) {
  const selected = new Set(filters.colors)

  function toggle(slug: string, pressed: boolean) {
    const next = colors.map((color) => color.slug).filter((s) => (s === slug ? pressed : selected.has(s)))
    setFilters({ colors: next.length > 0 ? next : null })
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-0.5">
        {colors.map((color) => {
          const pressed = selected.has(color.slug)
          return (
            <Toggle
              key={color.slug}
              pressed={pressed}
              onPressedChange={(next) => toggle(color.slug, next)}
              className="group h-auto min-h-14 flex-col gap-1 px-0 py-1 text-[11px] font-normal whitespace-normal aria-pressed:bg-transparent aria-pressed:font-medium"
            >
              <span
                aria-hidden
                className="relative grid size-6 place-items-center rounded-full border border-border shadow-xs ring-offset-2 ring-offset-background group-aria-pressed:ring-2 group-aria-pressed:ring-primary"
                style={{ background: color.hex }}
              >
                {pressed && (
                  <span className="grid size-3.5 place-items-center rounded-full bg-primary text-primary-foreground">
                    <CheckIcon className="size-2.5" strokeWidth={3} />
                  </span>
                )}
              </span>
              {/* Allow a break after "/" so "Đa sắc/Vân mây" fits on two lines. */}
              <span className="line-clamp-2 text-center leading-tight">{color.name_vi.replace("/", "/\u200b")}</span>
            </Toggle>
          )
        })}
        {/* Same shape as a colour swatch so it reads as "no colour yet". */}
        <Toggle
          pressed={filters.nocolor}
          onPressedChange={(next) => setFilters({ nocolor: next || null })}
          className="group h-auto min-h-14 flex-col gap-1 px-0 py-1 text-[11px] font-normal whitespace-normal aria-pressed:bg-transparent aria-pressed:font-medium"
        >
          <span
            aria-hidden
            className="relative grid size-6 place-items-center rounded-full border border-dashed border-muted-foreground/60 text-muted-foreground ring-offset-2 ring-offset-background group-aria-pressed:border-solid group-aria-pressed:ring-2 group-aria-pressed:ring-primary"
          >
            {filters.nocolor ? (
              <span className="grid size-3.5 place-items-center rounded-full bg-primary text-primary-foreground">
                <CheckIcon className="size-2.5" strokeWidth={3} />
              </span>
            ) : (
              <BanIcon className="size-3.5" />
            )}
          </span>
          <span className="line-clamp-2 text-center leading-tight">Chưa gắn màu</span>
        </Toggle>
      </div>

      {filters.colors.length > 1 && (
        <ToggleGroup
          aria-label="Cách khớp màu"
          variant="outline"
          size="sm"
          spacing={0}
          value={[filters.cm]}
          onValueChange={(value) => {
            const next = value[0] as ColorMode | undefined
            if (next) setFilters({ cm: next === "any" ? null : next })
          }}
          className="w-full"
        >
          <ToggleGroupItem value="any" className="flex-1">
            Có bất kỳ màu
          </ToggleGroupItem>
          <ToggleGroupItem value="all" className="flex-1">
            Có tất cả màu
          </ToggleGroupItem>
        </ToggleGroup>
      )}
    </div>
  )
}
