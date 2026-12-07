"use client"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { ColorOption } from "@/types/gallery"

type ColorSwatchesProps = {
  slugs: string[]
  colors: Record<string, ColorOption>
  /** Max swatches before collapsing into "+N" (grid cards show 3 — design.md §4.1). */
  max?: number
  /** Table cells get a tooltip with the colour name; cards rely on the alt/label text. */
  withTooltip?: boolean
  className?: string
}

/**
 * Round swatches for an image's colours. The name is always available as text
 * (sr-only label or tooltip) so information is never conveyed by colour alone.
 */
export function ColorSwatches({ slugs, colors, max = 3, withTooltip = false, className }: ColorSwatchesProps) {
  const known = slugs.flatMap((slug) => {
    const color = colors[slug]
    return color ? [color] : []
  })
  if (known.length === 0) return null

  const shown = known.slice(0, max)
  const hidden = known.length - shown.length
  const label = `Màu: ${known.map((c) => c.name_vi).join(", ")}`

  return (
    // `relative` anchors the sr-only label here; otherwise it escapes scroll containers
    // (e.g. the mobile "Ảnh tương tự" row) and widens the whole page.
    <span className={cn("relative flex shrink-0 items-center -space-x-1", className)}>
      <span className="sr-only">{label}</span>
      {shown.map((color) =>
        withTooltip ? (
          <Tooltip key={color.slug}>
            <TooltipTrigger
              render={<span tabIndex={0} />}
              className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Swatch hex={color.hex} />
            </TooltipTrigger>
            <TooltipContent>{color.name_vi}</TooltipContent>
          </Tooltip>
        ) : (
          <Swatch key={color.slug} hex={color.hex} />
        )
      )}
      {hidden > 0 && (
        <span aria-hidden className="pl-2 text-xs text-muted-foreground tabular">
          +{hidden}
        </span>
      )}
    </span>
  )
}

function Swatch({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden
      className="block size-3.5 rounded-full border border-surface ring-1 ring-border"
      // Data-driven swatch colour — the one allowed inline colour (rule.md §4).
      style={{ backgroundColor: hex }}
    />
  )
}
