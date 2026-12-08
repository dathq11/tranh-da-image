import Link from "next/link"

import { ColorSwatches } from "@/components/gallery/color-swatch"
import { ImageThumb } from "@/components/gallery/image-thumb"
import { Skeleton } from "@/components/ui/skeleton"
import { formatSize, imageAlt } from "@/lib/gallery/format"
import type { ColorOption, GalleryImage } from "@/types/gallery"

type SimilarImagesProps = {
  images: GalleryImage[]
  colors: Record<string, ColorOption>
  query: string
}

/** design.md §7: "Ảnh tương tự (cùng màu, kích thước gần)" — a scrollable row on mobile, a grid on desktop. */
export function SimilarImages({ images, colors, query }: SimilarImagesProps) {
  return (
    <section aria-labelledby="similar-heading" className="flex flex-col gap-3">
      <h2 id="similar-heading" className="text-base font-semibold">
        Ảnh tương tự <span className="font-normal text-muted-foreground">(cùng màu, kích thước gần)</span>
      </h2>
      {images.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có ảnh nào cùng màu và kích thước gần với ảnh này.</p>
      ) : (
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {images.map((image) => {
            const size = formatSize(image.size_w_cm, image.size_h_cm)
            const names = image.colors.flatMap((slug) => (colors[slug] ? [colors[slug].name_vi] : []))
            return (
              <li key={image.id} className="w-36 shrink-0 snap-start sm:w-auto">
                <Link
                  href={`/images/${encodeURIComponent(image.code)}${query}`}
                  className="flex flex-col gap-1.5 rounded-md border bg-surface p-1.5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <ImageThumb
                    src={image.thumbUrl}
                    alt={imageAlt(image.code, names, size)}
                    blurhash={image.blurhash}
                    sizes="(min-width: 1024px) 12rem, (min-width: 640px) 25vw, 9rem"
                  />
                  <span className="flex items-center justify-between gap-1 px-0.5">
                    <span className="truncate text-sm font-semibold tabular">{image.code}</span>
                    <ColorSwatches slugs={image.colors} colors={colors} />
                  </span>
                  <span className="truncate px-0.5 text-xs text-muted-foreground tabular">{size ?? "Chưa có kích thước"}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export function SimilarImagesSkeleton() {
  return (
    <section aria-busy="true" className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">
        Ảnh tương tự <span className="font-normal text-muted-foreground">(cùng màu, kích thước gần)</span>
      </h2>
      <div className="-mx-4 flex gap-3 overflow-hidden px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="aspect-square w-36 shrink-0 rounded-md sm:w-auto" />
        ))}
      </div>
    </section>
  )
}
