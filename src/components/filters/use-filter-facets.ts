"use client"

import { useQuery } from "@tanstack/react-query"
import * as React from "react"

import { createClient } from "@/lib/supabase/client"

export type SizePreset = { w: number; h: number; count: number }
export type TagOption = { tag: string; count: number }

/** design.md §5: the 8 most common sizes (with counts) and the tags in use. */
export function useFilterFacets() {
  const supabase = React.useMemo(() => createClient(), [])

  const sizes = useQuery({
    queryKey: ["filter-facets", "sizes"],
    queryFn: async ({ signal }): Promise<SizePreset[]> => {
      const { data, error } = await supabase.rpc("image_size_presets", { p_limit: 8 }).abortSignal(signal)
      if (error) throw new Error(`Failed to load size presets: ${error.code}`)
      return data.map((row) => ({ w: Number(row.w), h: Number(row.h), count: Number(row.count) }))
    },
    staleTime: 10 * 60 * 1000,
  })

  const tags = useQuery({
    queryKey: ["filter-facets", "tags"],
    queryFn: async ({ signal }): Promise<TagOption[]> => {
      const { data, error } = await supabase.rpc("image_tags").abortSignal(signal)
      if (error) throw new Error(`Failed to load tags: ${error.code}`)
      return data.map((row) => ({ tag: row.tag, count: Number(row.count) }))
    },
    staleTime: 10 * 60 * 1000,
  })

  return { sizePresets: sizes.data ?? [], tags: tags.data ?? [] }
}
