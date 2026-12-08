"use client"

import { ChevronsDownUpIcon, ChevronsUpDownIcon, PanelLeftCloseIcon } from "lucide-react"
import { z } from "zod"

import { ColorFilter } from "@/components/filters/color-filter"
import { DataQualityFilter } from "@/components/filters/data-quality-filter"
import { DateFilter } from "@/components/filters/date-filter"
import { OrientationFilter } from "@/components/filters/orientation-filter"
import { SearchFilter } from "@/components/filters/search-filter"
import { SizeFilter } from "@/components/filters/size-filter"
import { StoneTypeFilter } from "@/components/filters/stone-type-filter"
import { TagFilter } from "@/components/filters/tag-filter"
import { useFilterFacets } from "@/components/filters/use-filter-facets"
import type { GalleryFiltersApi } from "@/components/filters/use-gallery-filters"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useLocalStorageState } from "@/hooks/use-local-storage"
import { describeGroup } from "@/lib/filters/describe"
import type { FilterGroup } from "@/lib/filters/schema"
import type { GalleryLookups } from "@/types/gallery"

const SECTIONS = ["colors", "size", "orientation", "date", "type", "tags", "other"] as const
type Section = (typeof SECTIONS)[number]

const SECTION_LABELS: Record<Section, string> = {
  colors: "Màu sắc",
  size: "Kích thước",
  orientation: "Hướng",
  date: "Ngày đăng",
  type: "Loại đá",
  tags: "Tag",
  other: "Dọn dữ liệu",
}

/** Which URL filter groups each section owns, for the summary shown on collapsed sections. */
const SECTION_GROUPS: Record<Section, FilterGroup[]> = {
  colors: ["colors"],
  size: ["size", "range"],
  orientation: ["o"],
  date: ["date"],
  type: ["type"],
  tags: ["tags"],
  other: ["nosize", "nocolor"],
}

const openSectionsSchema = z.array(z.enum(SECTIONS))
const DEFAULT_OPEN: Section[] = ["colors", "size"]

type FilterPanelProps = {
  api: GalleryFiltersApi
  lookups: GalleryLookups
  /** Sidebar only: hides the whole panel. The sheet on phones has its own header. */
  onCollapse?: () => void
}

/**
 * design.md §5: filter groups ordered by how often they're used. Each group folds
 * (remembered), a folded group shows what it is filtering by, and the header can
 * fold/unfold every group at once or hide the panel.
 */
export function FilterPanel({ api, lookups, onCollapse }: FilterPanelProps) {
  const { filters, setFilters, groups, clearAll, today } = api
  const { sizePresets, tags } = useFilterFacets()
  const [open, setOpen] = useLocalStorageState("stone-gallery:filter-sections", openSectionsSchema, DEFAULT_OPEN)
  const active = new Set(groups)
  const allOpen = open.length === SECTIONS.length
  const labels = {
    colorNames: Object.fromEntries(Object.values(lookups.colors).map((c) => [c.slug, c.name_vi])),
    stoneTypeNames: lookups.stoneTypes,
  }

  const content: Record<Section, React.ReactNode> = {
    colors: <ColorFilter filters={filters} setFilters={setFilters} colors={Object.values(lookups.colors)} />,
    size: <SizeFilter filters={filters} setFilters={setFilters} presets={sizePresets} />,
    orientation: <OrientationFilter value={filters.o} setFilters={setFilters} />,
    date: <DateFilter filters={filters} setFilters={setFilters} today={today} />,
    type: (
      <StoneTypeFilter
        value={filters.type}
        setFilters={setFilters}
        options={Object.entries(lookups.stoneTypes).map(([slug, name]) => ({ slug, name }))}
      />
    ),
    tags: <TagFilter value={filters.tags} setFilters={setFilters} options={tags} />,
    other: <DataQualityFilter nosize={filters.nosize} nocolor={filters.nocolor} setFilters={setFilters} />,
  }

  /** "Màu: Xám, Trắng" → "Xám, Trắng": the section title already says what it is. */
  function summary(section: Section): string | null {
    const parts = SECTION_GROUPS[section]
      .filter((group) => active.has(group))
      .map((group) => describeGroup(group, filters, labels).replace(/^[^:]+:\s*/, ""))
    return parts.length > 0 ? parts.join(" · ") : null
  }

  const toggleAll = (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="shrink-0"
            aria-label={allOpen ? "Thu gọn tất cả nhóm" : "Mở rộng tất cả nhóm"}
            onClick={() => setOpen(allOpen ? [] : [...SECTIONS])}
          />
        }
      >
        {allOpen ? <ChevronsDownUpIcon aria-hidden /> : <ChevronsUpDownIcon aria-hidden />}
      </TooltipTrigger>
      <TooltipContent>{allOpen ? "Thu gọn tất cả nhóm" : "Mở rộng tất cả nhóm"}</TooltipContent>
    </Tooltip>
  )

  return (
    <div className="flex flex-col gap-2">
      {onCollapse ? (
        <>
          <div className="flex items-center gap-1">
            <h2 className="mr-auto text-sm font-semibold">
              Bộ lọc
              {groups.length > 0 && <span className="ml-1 font-normal text-muted-foreground tabular">({groups.length})</span>}
            </h2>
            {groups.length > 0 && (
              <Button variant="ghost" size="xs" onClick={clearAll} className="text-muted-foreground">
                Xoá lọc
              </Button>
            )}
            {toggleAll}
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Ẩn bộ lọc" onClick={onCollapse} />}>
                <PanelLeftCloseIcon aria-hidden />
              </TooltipTrigger>
              <TooltipContent>Ẩn bộ lọc</TooltipContent>
            </Tooltip>
          </div>
          <SearchFilter value={filters.q} setFilters={setFilters} />
        </>
      ) : (
        // In the sheet the title and "Xoá tất cả" live in its header and footer.
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <SearchFilter value={filters.q} setFilters={setFilters} />
          </div>
          {toggleAll}
        </div>
      )}

      <Accordion
        multiple
        value={open}
        onValueChange={(value) => setOpen(openSectionsSchema.catch(DEFAULT_OPEN).parse(value))}
      >
        {SECTIONS.map((section) => {
          const text = open.includes(section) ? null : summary(section)
          return (
            <AccordionItem key={section} value={section}>
              <AccordionTrigger className="items-center gap-2 py-2.5 hover:no-underline">
                <span className="shrink-0">{SECTION_LABELS[section]}</span>
                {text && (
                  <span className="ml-auto min-w-0 truncate text-xs font-normal text-primary" title={text}>
                    {text}
                  </span>
                )}
              </AccordionTrigger>
              <AccordionContent className="pb-3">{content[section]}</AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </div>
  )
}
