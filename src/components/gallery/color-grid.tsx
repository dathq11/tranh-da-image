"use client"

import { CheckIcon } from "lucide-react"

import { Toggle } from "@/components/ui/toggle"
import type { ColorOption } from "@/types/gallery"

/** design.md §5.1 swatch grid (28px swatch + name), multi-select. */
export function ColorGrid({
  colors,
  value,
  onChange,
}: {
  colors: ColorOption[]
  value: string[]
  onChange: (next: string[]) => void
}) {
  const selected = new Set(value)
  return (
    <div className="grid grid-cols-4 gap-1">
      {colors.map((color) => {
        const pressed = selected.has(color.slug)
        return (
          <Toggle
            key={color.slug}
            pressed={pressed}
            onPressedChange={(next) =>
              onChange(colors.map((c) => c.slug).filter((slug) => (slug === color.slug ? next : selected.has(slug))))
            }
            className="group h-auto min-h-16 flex-col gap-1 px-0.5 py-1.5 text-xs font-normal whitespace-normal aria-pressed:bg-transparent"
          >
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-full border border-border ring-offset-2 ring-offset-background group-aria-pressed:ring-2 group-aria-pressed:ring-primary"
              style={{ background: color.hex }}
            >
              {pressed && (
                <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="line-clamp-2 text-center leading-tight">{color.name_vi.replace("/", "/\u200b")}</span>
          </Toggle>
        )
      })}
    </div>
  )
}
