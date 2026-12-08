"use client"

import { useQuery } from "@tanstack/react-query"
import * as React from "react"

import { createClient } from "@/lib/supabase/client"

export type SizePreset = { w: number; h: number; count: number }

/** design.md §5: the 8 most common sizes, with counts. */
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


  return { sizePresets: sizes.data ?? [] }
}
