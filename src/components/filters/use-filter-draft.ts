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
 * "Xem kết quả" (`apply`). Changes made elsewhere (chip ✕, "Xoá lọc", search box) still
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

  const { setFilters: setApplied, clearAll: clearApplied } = api
  const apply = React.useCallback(() => {
    const patch: Partial<Record<keyof GalleryFilters, unknown>> = {}
    for (const key of KEYS) {
      // Defaults become null so they drop out of the URL.
      if (!same(draft[key], applied[key])) patch[key] = same(draft[key], EMPTY_FILTERS[key]) ? null : draft[key]
    }
    if (Object.keys(patch).length > 0) setApplied(patch as Parameters<SetFilters>[0])
  }, [setApplied, draft, applied])

  const discard = React.useCallback(() => setDraft(applied), [applied])

  /** "Xoá lọc / Xoá tất cả" acts at once: clears both the library and the draft. */
  const clearAll = React.useCallback(() => {
    setDraft(EMPTY_FILTERS)
    clearApplied()
  }, [clearApplied])

  const filterOps = React.useMemo(() => buildFilterOps(draft, { today: api.today }), [draft, api.today])
  const count = useDraftCount(filterOps, dirty)

  return {
    filters: draft,
    setFilters,
    groups: activeGroups(draft),
    today: api.today,
    dirty,
    apply,
    discard,
    clearAll,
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
