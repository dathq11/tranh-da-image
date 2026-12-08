import * as React from "react"

/** Live `matchMedia` result; false during SSR and the first client render. */
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    [query]
  )
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

/** Tailwind `lg` (sidebar layout, design.md §3). */
export const LG_QUERY = "(min-width: 64rem)"
