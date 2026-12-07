"use client"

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
import { Badge } from "@/components/ui/badge"
import { useLocalStorageState } from "@/hooks/use-local-storage"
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
  other: "Khác",
}

/** Which URL filter groups each section owns, for the "active" dot on collapsed sections. */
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
const DEFAULT_OPEN: Section[] = ["colors", "size", "orientation", "date"]

type FilterPanelProps = {
  api: GalleryFiltersApi
  lookups: GalleryLookups
}

/** design.md §5: filter groups ordered by how often they're used; open state is remembered. */
export function FilterPanel({ api, lookups }: FilterPanelProps) {
  const { filters, setFilters, groups, today } = api
  const { sizePresets, tags } = useFilterFacets()
  const [open, setOpen] = useLocalStorageState("stone-gallery:filter-sections", openSectionsSchema, DEFAULT_OPEN)
  const active = new Set(groups)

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

  return (
    <div className="flex flex-col gap-3">
      <SearchFilter value={filters.q} setFilters={setFilters} />
      <Accordion
        multiple
        value={open}
        onValueChange={(value) => setOpen(openSectionsSchema.catch(DEFAULT_OPEN).parse(value))}
      >
        {SECTIONS.map((section) => {
          const isActive = SECTION_GROUPS[section].some((group) => active.has(group))
          return (
            <AccordionItem key={section} value={section}>
              <AccordionTrigger className="py-3">
                <span className="flex items-center gap-2">
                  {SECTION_LABELS[section]}
                  {isActive && (
                    <Badge className="size-2 rounded-full p-0" aria-label="đang lọc">
                      <span className="sr-only">đang lọc</span>
                    </Badge>
                  )}
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">{content[section]}</AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </div>
  )
}
