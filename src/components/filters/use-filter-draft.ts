"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import * as React from "react"

import type { GalleryFiltersApi, SetFilters } from "@/components/filters/use-gallery-filters"
import { applyFilterOps, buildFilterOps } from "@/lib/filters/build-query"
import { EMPTY_FILTERS, activeGroups, type GalleryFilters } from "@/lib/filters/schema"
import { createClient } from "@/lib/supabase/client"

const KEYS = Object.keys(EMPTY_FILTERS) as (keyof GalleryFilters)[]
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export type FilterDraft = ReturnType<typeof useFilterDraft>

/**
 * Filters picked in the panel are a draft: the library only changes when the user presses
 * "Xem kết quả" (`apply`); "Làm mới" (`reset`) only clears the draft. This includes the
 * panel's search box. Changes made outside the panel (chip ✕, "Xoá tất cả", ⌘K search) still
 * flow into the draft, key by key, without wiping what the user is still picking.
 */
export function useFilterDraft(api: GalleryFiltersApi) {
  const applied = api.filters
  const [draft, setDraft] = React.useState<GalleryFilters>(applied)
  const [base, setBase] = React.useState<GalleryFilters>(applied)

  if (!same(base, applied)) {
    const next = { ...draft }
    for (const key of KEYS) {
      if (!same(base[key], applied[key])) (next as Record<string, unknown>)[key] = applied[key]
    }
    setBase(applied)
    setDraft(next)
  }

  const setFilters = React.useCallback<SetFilters>((patch) => {
    setDraft((current) => {
      const next = { ...current }
      for (const [key, value] of Object.entries(patch) as [keyof GalleryFilters, unknown][]) {
        ;(next as Record<string, unknown>)[key] = value ?? EMPTY_FILTERS[key]
      }
      return next
    })
  }, [])

  const dirty = KEYS.some((key) => !same(draft[key], applied[key]))

  const { setFilters: setApplied } = api
  /** `latest` carries a value typed in the same event (Enter in the search box). */
  const apply = React.useCallback(
    (latest?: Partial<GalleryFilters>) => {
      const next = latest ? { ...draft, ...latest } : draft
      if (latest) setDraft(next)
      const patch: Partial<Record<keyof GalleryFilters, unknown>> = {}
      for (const key of KEYS) {
        // Defaults become null so they drop out of the URL.
        if (!same(next[key], applied[key])) patch[key] = same(next[key], EMPTY_FILTERS[key]) ? null : next[key]
      }
      if (Object.keys(patch).length > 0) setApplied(patch as Parameters<SetFilters>[0])
    },
    [setApplied, draft, applied]
  )

  /** "Làm mới": unpick everything in the panel; the library changes once "Xem kết quả" is pressed. */
  const reset = React.useCallback(() => setDraft(EMPTY_FILTERS), [])

  const filterOps = React.useMemo(() => buildFilterOps(draft, { today: api.today }), [draft, api.today])
  const count = useDraftCount(filterOps, dirty)

  return {
    filters: draft,
    setFilters,
    groups: activeGroups(draft),
    today: api.today,
    dirty,
    apply,
    reset,
    /** Something in the panel that "Làm mới" would clear. */
    canReset: KEYS.some((key) => !same(draft[key], EMPTY_FILTERS[key])),
    /** Matching images for the draft; null while counting or when nothing changed. */
    count: dirty ? count : null,
  }
}

/** "Xem 23 kết quả": a head-only count for the draft, so nothing is listed until applied. */
function useDraftCount(filterOps: ReturnType<typeof buildFilterOps>, enabled: boolean): number | null {
  const supabase = React.useMemo(() => createClient(), [])
  const query = useQuery({
    queryKey: ["gallery-count", filterOps],
    queryFn: async ({ signal }) => {
      const { count, error } = await applyFilterOps(
        supabase.from("images").select("id", { count: "exact", head: true }).is("deleted_at", null),
        filterOps
      ).abortSignal(signal)
      if (error) throw new Error(`Failed to count images: ${error.code}`)
      return count ?? 0
    },
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
  return enabled && !query.isPlaceholderData ? (query.data ?? null) : null
}
