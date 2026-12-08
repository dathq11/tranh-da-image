import type { FilterOp } from "@/lib/filters/build-query"
import type { SortValue } from "@/lib/filters/schema"

/** Shared by the client list and the server prefetch, so the prefetched page is picked up. */
export function galleryQueryKey(sort: SortValue, filterOps: FilterOp[]) {
  return ["gallery-images", { sort, filterOps }] as const
}
