"use client"

import * as React from "react"

import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type StoneTypeOption = { slug: string; name: string }

const SEARCH_THRESHOLD = 8

/** design.md §5.5: checkbox list, with a search box once there are more than 8 types. */
export function StoneTypeFilter({
  value,
  setFilters,
  options,
}: {
  value: string[]
  setFilters: SetFilters
  options: StoneTypeOption[]
}) {
  const [search, setSearch] = React.useState("")
  const selected = new Set(value)
  const needle = search.trim().toLowerCase()
  const visible = needle ? options.filter((o) => o.name.toLowerCase().includes(needle)) : options

  function toggle(slug: string, checked: boolean) {
    const next = options.map((o) => o.slug).filter((s) => (s === slug ? checked : selected.has(s)))
    setFilters({ type: next.length > 0 ? next : null })
  }

  return (
    <div className="flex flex-col gap-2">
      {options.length > SEARCH_THRESHOLD && (
        <Input
          type="search"
          aria-label="Tìm loại đá"
          placeholder="Tìm loại đá…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-9"
        />
      )}
      {visible.map((option) => {
        const id = `stone-type-${option.slug}`
        return (
          <Field key={option.slug} orientation="horizontal">
            <Checkbox id={id} checked={selected.has(option.slug)} onCheckedChange={(c) => toggle(option.slug, c)} />
            <FieldLabel htmlFor={id} className="font-normal">
              {option.name}
            </FieldLabel>
          </Field>
        )
      })}
      {visible.length === 0 && <p className="text-sm text-muted-foreground">Không có loại đá phù hợp</p>}
    </div>
  )
}
