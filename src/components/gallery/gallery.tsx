"use client"

import { RotateCwIcon, WifiOffIcon } from "lucide-react"
import { useQueryState } from "nuqs"
import * as React from "react"

import { GallerySkeleton } from "@/components/gallery/gallery-skeleton"
import { GalleryToolbar } from "@/components/gallery/gallery-toolbar"
import { ImageGrid } from "@/components/gallery/image-grid"
import { ImageTable } from "@/components/gallery/image-table"
import { useGalleryImages } from "@/components/gallery/use-gallery-images"
import { useViewPrefs } from "@/components/gallery/use-view-prefs"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { sortParser } from "@/lib/filters/schema"
import type { GalleryLookups } from "@/types/gallery"

type GalleryProps = {
  total: number
  lookups: GalleryLookups
}

/** Library: toolbar + Grid/Table with infinite, virtualised loading. */
export function Gallery({ total, lookups }: GalleryProps) {
  const [sort, setSort] = useQueryState("sort", sortParser)
  const [prefs, updatePrefs] = useViewPrefs()
  const query = useGalleryImages(sort)
  const { images, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = query

  const loadMore = React.useCallback(() => {
    void fetchNextPage()
  }, [fetchNextPage])

  const showSort = React.useCallback(
    (next: typeof sort) => {
      void setSort(next === sortParser.defaultValue ? null : next)
      window.scrollTo({ top: 0 })
    },
    [setSort]
  )

  return (
    <section aria-label="Kết quả" className="flex flex-col gap-4">
      <GalleryToolbar
        total={total}
        sort={sort}
        onSortChange={showSort}
        prefs={prefs}
        onPrefsChange={updatePrefs}
      />

      {query.isError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm sm:flex-row sm:items-center"
        >
          <WifiOffIcon aria-hidden className="size-4 shrink-0 text-warning" />
          <p className="flex-1">
            {images.length > 0
              ? "Không tải thêm được ảnh. Kiểm tra kết nối mạng rồi thử lại."
              : "Không tải được danh sách ảnh. Kiểm tra kết nối mạng rồi thử lại."}
          </p>
          <Button variant="outline" size="lg" onClick={() => void (images.length > 0 ? fetchNextPage() : refetch())}>
            <RotateCwIcon aria-hidden />
            Thử lại
          </Button>
        </div>
      )}

      {query.isPending ? (
        <GallerySkeleton view={prefs.view} />
      ) : prefs.view === "grid" ? (
        <ImageGrid
          images={images}
          lookups={lookups}
          thumbSize={prefs.thumbSize}
          fit={prefs.fill ? "cover" : "contain"}
          hasNextPage={hasNextPage && !query.isError}
          isFetchingNextPage={isFetchingNextPage}
          onLoadMore={loadMore}
        />
      ) : (
        <ImageTable
          images={images}
          lookups={lookups}
          sort={sort}
          onSortChange={showSort}
          density={prefs.density}
          hiddenColumns={prefs.hiddenColumns}
          hasNextPage={hasNextPage && !query.isError}
          isFetchingNextPage={isFetchingNextPage}
          onLoadMore={loadMore}
        />
      )}

      {prefs.view === "grid" && isFetchingNextPage && (
        <p role="status" className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
          <Spinner /> Đang tải thêm ảnh…
        </p>
      )}
      {!query.isPending && !hasNextPage && images.length > 0 && (
        <p className="py-4 text-center text-xs text-muted-foreground">Đã hiển thị tất cả ảnh</p>
      )}
    </section>
  )
}
