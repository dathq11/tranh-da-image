import { PageContainer } from "@/components/layout/page-header"
import { PageLoadingOverlay } from "@/components/layout/page-loading"
import { Skeleton } from "@/components/ui/skeleton"

/** Shown at once when a photo is opened from the library, while the server loads it. */
export default function ImageDetailLoading() {
  return (
    <PageContainer className="gap-6">
      <Skeleton className="h-8 w-32" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Skeleton className="h-[55dvh] max-h-176 rounded-xl lg:h-[70dvh]" />
        <div className="flex flex-col gap-3 rounded-xl border bg-surface p-4">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="mt-4 h-10 w-full" />
        </div>
      </div>
      <PageLoadingOverlay label="Đang tải ảnh…" />
    </PageContainer>
  )
}
