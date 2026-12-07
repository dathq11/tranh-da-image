import { ColorSwatches } from "@/components/gallery/color-swatch"
import { Badge } from "@/components/ui/badge"
import { formatOrientation, formatPostedAt, formatSize } from "@/lib/gallery/format"
import type { ColorOption } from "@/types/gallery"

export type DetailFacts = {
  colors: string[]
  sizeW: number | null
  sizeH: number | null
  stoneType: string | null
  tags: string[]
  postedAt: string
  note: string | null
}

type DetailInfoProps = {
  facts: DetailFacts
  colors: Record<string, ColorOption>
  stoneTypes: Record<string, string>
  creatorName: string | null
}

const orientationOf = (w: number | null, h: number | null) =>
  w === null || h === null ? null : w > h ? "ngang" : w < h ? "doc" : "vuong"

/** design.md §7 read-only facts: Màu, KT, Hướng, Loại, Tag, Ngày đăng, Người đăng. */
export function DetailInfo({ facts, colors, stoneTypes, creatorName }: DetailInfoProps) {
  const colorNames = facts.colors.flatMap((slug) => (colors[slug] ? [colors[slug].name_vi] : []))
  const rows: [string, React.ReactNode][] = [
    [
      "Màu",
      colorNames.length > 0 ? (
        <span className="flex items-center gap-2">
          <ColorSwatches slugs={facts.colors} colors={colors} max={5} />
          <span aria-hidden>{colorNames.join(", ")}</span>
        </span>
      ) : null,
    ],
    ["Kích thước", formatSize(facts.sizeW, facts.sizeH)],
    ["Hướng", formatOrientation(orientationOf(facts.sizeW, facts.sizeH))],
    ["Loại đá", facts.stoneType ? (stoneTypes[facts.stoneType] ?? facts.stoneType) : null],
    [
      "Tag",
      facts.tags.length > 0 ? (
        <span className="flex flex-wrap gap-1">
          {facts.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </span>
      ) : null,
    ],
    ["Ngày đăng", formatPostedAt(facts.postedAt)],
    ["Người đăng", creatorName],
  ]

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 tabular">{value ?? <span className="text-muted-foreground">—</span>}</dd>
          </div>
        ))}
      </dl>
      {facts.note && (
        <div className="rounded-md bg-surface-muted p-3 text-sm whitespace-pre-line">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Ghi chú nội bộ</p>
          {facts.note}
        </div>
      )}
    </div>
  )
}
