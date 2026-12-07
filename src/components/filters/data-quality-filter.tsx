"use client"

import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"

/** design.md §5.7: find images that still need a size or colour. */
export function DataQualityFilter({
  nosize,
  nocolor,
  setFilters,
}: {
  nosize: boolean
  nocolor: boolean
  setFilters: SetFilters
}) {
  return (
    <div className="flex flex-col gap-2">
      <Field orientation="horizontal">
        <Checkbox id="filter-nosize" checked={nosize} onCheckedChange={(c) => setFilters({ nosize: c || null })} />
        <FieldLabel htmlFor="filter-nosize" className="font-normal">
          Chưa có kích thước
        </FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Checkbox id="filter-nocolor" checked={nocolor} onCheckedChange={(c) => setFilters({ nocolor: c || null })} />
        <FieldLabel htmlFor="filter-nocolor" className="font-normal">
          Chưa gắn màu
        </FieldLabel>
      </Field>
    </div>
  )
}
