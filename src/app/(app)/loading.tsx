import { PageContainer } from "@/components/layout/page-header"
import { PageLoadingOverlay } from "@/components/layout/page-loading"
import { Skeleton } from "@/components/ui/skeleton"

const SKELETON_IDS = Array.from({ length: 12 }, (_, i) => `skeleton-${i}`)

export default function AppLoading() {
  return (
    <PageContainer>
      <PageLoadingOverlay />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {SKELETON_IDS.map((id) => (
          <div key={id} className="flex flex-col gap-2 rounded-md border bg-surface p-2">
            <Skeleton className="aspect-square w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </PageContainer>
  )
}
