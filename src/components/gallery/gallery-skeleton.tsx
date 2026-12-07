import { Skeleton } from "@/components/ui/skeleton"

const IDS = Array.from({ length: 12 }, (_, i) => `gallery-skeleton-${i}`)

/** design.md §4.3: skeleton shaped like the real cards / rows, 12 items. */
export function GallerySkeleton({ view }: { view: "grid" | "table" }) {
  if (view === "table") {
    return (
      <div className="flex flex-col rounded-md border bg-surface" aria-hidden>
        {IDS.map((id) => (
          <div key={id} className="flex h-14 items-center gap-4 border-b px-3 last:border-b-0">
            <Skeleton className="size-10 shrink-0" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="hidden h-4 w-28 sm:block" />
            <Skeleton className="hidden h-4 w-20 md:block" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-6" aria-hidden>
      {IDS.map((id) => (
        <div key={id} className="flex flex-col gap-2 rounded-md border bg-surface p-1.5 sm:p-2">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}
