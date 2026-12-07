"use client"

import { useInfiniteQuery } from "@tanstack/react-query"
import * as React from "react"

import type { SortValue } from "@/lib/filters/schema"
import { fetchImagePage } from "@/lib/gallery/fetch-images"
import type { Cursor } from "@/lib/gallery/pagination"
import { createClient } from "@/lib/supabase/client"

/** Infinite list of library images; TanStack Query aborts stale requests on key change. */
const FIRST_PAGE: Cursor | null = null

export function useGalleryImages(sort: SortValue) {
  const supabase = React.useMemo(() => createClient(), [])

  const query = useInfiniteQuery({
    queryKey: ["gallery-images", { sort }],
    queryFn: ({ pageParam, signal }) => fetchImagePage(supabase, { sort, cursor: pageParam, signal }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    // Signed thumbnail URLs live 1 hour; refresh well before they expire.
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  const images = React.useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  )

  return { ...query, images }
}
