"use client"

import { PanelLeftOpenIcon, RotateCwIcon, WifiOffIcon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useQueryState } from "nuqs"
import * as React from "react"
import { z } from "zod"

import { ActiveFilterChips } from "@/components/filters/active-filter-chips"
import { FilterSheet } from "@/components/filters/filter-sheet"
import { FilterSidebar } from "@/components/filters/filter-sidebar"
import { NoResults } from "@/components/filters/no-results"
import { useGalleryFilters } from "@/components/filters/use-gallery-filters"
import { GallerySkeleton } from "@/components/gallery/gallery-skeleton"
import { GalleryToolbar, ResultBar } from "@/components/gallery/gallery-toolbar"
import { ImageGrid } from "@/components/gallery/image-grid"
import { ImageTable } from "@/components/gallery/image-table"
import { useGalleryImages } from "@/components/gallery/use-gallery-images"
import { useViewPrefs } from "@/components/gallery/use-view-prefs"
import { GridSelectAll } from "@/components/gallery/grid-select-all"
import { SelectionBar } from "@/components/selection/selection-bar"
import { useGallerySelection } from "@/components/selection/use-gallery-selection"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useLocalStorageState } from "@/hooks/use-local-storage"
import type { FilterLabelLookups } from "@/lib/filters/describe"
import { sortParser } from "@/lib/filters/schema"
import { cn } from "@/lib/utils"
import type { GalleryLookups } from "@/types/gallery"

/** Desktop: whether the filter sidebar is shown (phones use the sheet). */
const panelOpenSchema = z.boolean()

type GalleryProps = {
  /** All images in the library (unfiltered), shown until the first filtered count arrives. */
  total: number
  lookups: GalleryLookups
}

/** Library: FilterPanel + toolbar + Grid/Table with infinite, virtualised loading. */
export function Gallery({ total, lookups }: GalleryProps) {
  const [sort, setSort] = useQueryState("sort", sortParser)
  const [prefs, updatePrefs] = useViewPrefs()
  const filterApi = useGalleryFilters()
  const [panelOpen, setPanelOpen] = useLocalStorageState("stone-gallery:filter-panel-open", panelOpenSchema, true)
  const query = useGalleryImages(sort, filterApi.filterOps)
  const searchParams = useSearchParams()
  const detailQuery = searchParams.size > 0 ? `?${searchParams.toString()}` : ""
  const { images, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = query
  const resultCount = query.total ?? (filterApi.groups.length === 0 ? total : null)
  const visibleItems = React.useMemo(() => images.map((image) => ({ id: image.id, code: image.code })), [images])
  const selection = useGallerySelection(visibleItems)

  // A new or edited filter starts a fresh pick: images selected under the old filter may not
  // even be in the new results, and sending them by mistake is worse than re-selecting.
  const filterKey = JSON.stringify(filterApi.filterOps)
  const lastFilterKey = React.useRef(filterKey)
  const clearSelection = selection.clear
  React.useEffect(() => {
    if (lastFilterKey.current === filterKey) return
    lastFilterKey.current = filterKey
    clearSelection()
  }, [filterKey, clearSelection])

  const labels = React.useMemo<FilterLabelLookups>(
    () => ({
      colorNames: Object.fromEntries(Object.values(lookups.colors).map((c) => [c.slug, c.name_vi])),
      stoneTypeNames: lookups.stoneTypes,
    }),
    [lookups]
  )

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

  const isEmpty = !query.isPending && !query.isError && images.length === 0

  return (
    <div className="flex gap-6">
      {panelOpen && (
        <aside
          aria-label="Bộ lọc"
          className="sticky top-[calc(var(--spacing-topbar)+1rem)] hidden max-h-[calc(100dvh-var(--spacing-topbar)-2rem)] w-filter-panel shrink-0 self-start overflow-y-auto overscroll-contain rounded-lg border bg-surface lg:block"
        >
          <FilterSidebar api={filterApi} lookups={lookups} onCollapse={() => setPanelOpen(false)} />
        </aside>
      )}

      <section aria-label="Kết quả" className="flex min-w-0 flex-1 flex-col gap-3">
        <GalleryToolbar
          leading={
            <>
              <FilterSheet api={filterApi} lookups={lookups} total={resultCount} />
              {!panelOpen && (
                <Button variant="outline" size="lg" className="hidden bg-surface lg:inline-flex" onClick={() => setPanelOpen(true)}>
                  <PanelLeftOpenIcon aria-hidden />
                  Bộ lọc{filterApi.groups.length > 0 && <span className="tabular">({filterApi.groups.length})</span>}
                </Button>
              )}
            </>
          }
          sort={sort}
          onSortChange={showSort}
          prefs={prefs}
          onPrefsChange={updatePrefs}
        />
        <ActiveFilterChips api={filterApi} labels={labels} />
        <ResultBar
          total={resultCount ?? 0}
          selectAll={
            prefs.view === "grid" && images.length > 0 ? (
              <GridSelectAll
                headerState={selection.headerState}
                toggleAllVisible={selection.toggleAllVisible}
                loaded={images.length}
                total={resultCount ?? images.length}
              />
            ) : null
          }
        />

        {query.isError && (
          <Alert>
            <WifiOffIcon aria-hidden />
            <AlertTitle>Mất kết nối</AlertTitle>
            <AlertDescription>
              {images.length > 0 ? "Không tải thêm được ảnh." : "Không tải được danh sách ảnh."} Kiểm tra mạng rồi thử lại.
            </AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={() => void (images.length > 0 ? fetchNextPage() : refetch())}>
                <RotateCwIcon aria-hidden />
                Thử lại
              </Button>
            </AlertAction>
          </Alert>
        )}

        {/* Previous results stay (dimmed) while a new filter loads. */}
        <div aria-busy={query.isPlaceholderData} className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}>
          {query.isPending ? (
            <GallerySkeleton view={prefs.view} />
          ) : isEmpty ? (
            <NoResults api={filterApi} labels={labels} />
          ) : prefs.view === "grid" ? (
            <ImageGrid
              images={images}
              lookups={lookups}
              thumbSize={prefs.thumbSize}
              fit={prefs.fill ? "cover" : "contain"}
              hasNextPage={hasNextPage && !query.isError}
              isFetchingNextPage={isFetchingNextPage}
              onLoadMore={loadMore}
              detailQuery={detailQuery}
              selection={selection.selection}
              onSelect={selection.select}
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
              detailQuery={detailQuery}
              selection={selection}
            />
          )}
        </div>

        {prefs.view === "grid" && isFetchingNextPage && (
          <p role="status" className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
            <Spinner /> Đang tải thêm ảnh…
          </p>
        )}
        {!query.isPending && !hasNextPage && images.length > 0 && (
          <p className="py-4 text-center text-xs text-muted-foreground">Đã hiển thị tất cả ảnh</p>
        )}
        {/* Room so the floating SelectionBar never covers the last row. */}
        {selection.selectionMode && <div aria-hidden className="h-20" />}
      </section>
      <SelectionBar selection={selection.selection} onClear={selection.clear} />
    </div>
  )
}
