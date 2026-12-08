import type { QueryClient } from "@tanstack/react-query"

/**
 * The library list is cached for minutes (signed thumbnail URLs live an hour), so every
 * change to images must mark it stale: the next visit to the library then refetches
 * instead of showing the old list until a manual reload.
 */
export function invalidateLibrary(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["gallery-images"] }),
    queryClient.invalidateQueries({ queryKey: ["filter-facets"] }),
    queryClient.invalidateQueries({ queryKey: ["gallery-count"] }),
  ])
}
