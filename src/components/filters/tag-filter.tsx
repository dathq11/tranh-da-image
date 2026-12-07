"use client"

import type { TagOption } from "@/components/filters/use-filter-facets"
import type { SetFilters } from "@/components/filters/use-gallery-filters"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { formatCount } from "@/lib/gallery/format"

/** design.md §5.6: multi-select combobox of tags in use (with counts). */
export function TagFilter({ value, setFilters, options }: { value: string[]; setFilters: SetFilters; options: TagOption[] }) {
  const anchor = useComboboxAnchor()
  const counts = new Map(options.map((option) => [option.tag, option.count]))
  // Keep selected tags selectable even when no image uses them any more.
  const items = [...new Set([...options.map((option) => option.tag), ...value])]

  return (
    <Combobox
      multiple
      items={items}
      value={value}
      onValueChange={(next: string[]) => setFilters({ tags: next.length > 0 ? next : null })}
    >
      <ComboboxChips ref={anchor} className="min-h-9 bg-surface">
        <ComboboxValue>
          {(selected: string[]) => (
            <>
              {selected.map((tag) => (
                <ComboboxChip key={tag}>{tag}</ComboboxChip>
              ))}
              <ComboboxChipsInput aria-label="Lọc theo tag" placeholder={selected.length ? "" : "Chọn tag…"} />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>Không có tag phù hợp</ComboboxEmpty>
        <ComboboxList>
          {(tag: string) => (
            <ComboboxItem key={tag} value={tag}>
              <span className="flex-1">{tag}</span>
              {counts.has(tag) && <span className="text-xs text-muted-foreground tabular">{formatCount(counts.get(tag) ?? 0)}</span>}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
