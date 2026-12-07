"use client"

import { useQueryStates } from "nuqs"
import * as React from "react"

import { buildFilterOps, todayInVietnam } from "@/lib/filters/build-query"
import {
  activeGroups,
  clearAllPatch,
  clearGroupPatch,
  filterParsers,
  type FilterGroup,
  type GalleryFilters,
} from "@/lib/filters/schema"

export type SetFilters = (patch: { [K in keyof GalleryFilters]?: GalleryFilters[K] | null }) => void

/**
 * Library filters, with the URL as the only source of truth (rule.md §2 · nuqs).
 * `replace` keeps the back button for leaving the page rather than undoing every click.
 */
export function useGalleryFilters() {
  const [filters, setQueryStates] = useQueryStates(filterParsers, { history: "replace" })
  // "Hôm nay" is fixed for the visit so query keys stay stable around midnight.
  const [today] = React.useState(() => todayInVietnam(new Date()))

  const setFilters = React.useCallback<SetFilters>(
    (patch) => {
      void setQueryStates(patch)
      window.scrollTo({ top: 0 })
    },
    [setQueryStates]
  )

  const filterOps = React.useMemo(() => buildFilterOps(filters, { today }), [filters, today])
  const groups = React.useMemo(() => activeGroups(filters), [filters])

  const clearGroup = React.useCallback((group: FilterGroup) => setFilters(clearGroupPatch(group)), [setFilters])
  const clearAll = React.useCallback(() => setFilters(clearAllPatch()), [setFilters])

  return { filters, setFilters, filterOps, groups, clearGroup, clearAll, today }
}

export type GalleryFiltersApi = ReturnType<typeof useGalleryFilters>
