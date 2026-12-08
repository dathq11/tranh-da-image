"use client"

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query"
import * as React from "react"

import type { FilterOp } from "@/lib/filters/build-query"
import type { SortValue } from "@/lib/filters/schema"
import { fetchImagePage } from "@/lib/gallery/fetch-images"
import type { Cursor } from "@/lib/gallery/pagination"
import { galleryQueryKey } from "@/lib/gallery/query-keys"
import { createClient } from "@/lib/supabase/client"

const FIRST_PAGE: Cursor | null = null

/**
 * Infinite list of library images for the current sort + filters.
 * TanStack Query aborts the stale request when the key changes; the previous
 * results stay on screen until the new ones arrive (no skeleton flash per filter tweak).
 */
export function useGalleryImages(sort: SortValue, filterOps: FilterOp[]) {
  const supabase = React.useMemo(() => createClient(), [])

  const query = useInfiniteQuery({
    queryKey: galleryQueryKey(sort, filterOps),
    queryFn: ({ pageParam, signal }) =>
      fetchImagePage(supabase, { sort, filterOps, cursor: pageParam, signal }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    placeholderData: keepPreviousData,
    // Signed thumbnail URLs live 1 hour; refresh well before they expire.
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  const images = React.useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  )
  const total = query.data?.pages[0]?.total ?? null

  return { ...query, images, total }
}
