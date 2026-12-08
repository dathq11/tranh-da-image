"use client"

import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, ImageOffIcon, XIcon } from "lucide-react"
import * as React from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { formatSize } from "@/lib/gallery/format"
import type { PublicShareImage } from "@/lib/shares/public"

type ShareLightboxProps = {
  images: PublicShareImage[]
  /** Index of the open photo, or null when closed. */
  index: number | null
  onIndexChange: (index: number | null) => void
  downloadHref: ((code: string) => string) | null
}

/** design.md §9 lightbox: full-screen photo, swipe on phones, ←/→ and buttons on desktop. */
export function ShareLightbox({ images, index, onIndexChange, downloadHref }: ShareLightboxProps) {
  const [api, setApi] = React.useState<CarouselApi>()
  const open = index !== null
  const current = index !== null ? images[index] : undefined

  React.useEffect(() => {
    if (!api) return
    const onSelect = () => onIndexChange(api.selectedScrollSnap())
    api.on("select", onSelect)
    return () => {
      api.off("select", onSelect)
    }
  }, [api, onIndexChange])

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onIndexChange(null)}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-background p-0 ring-0 sm:max-w-none"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") api?.scrollPrev()
          if (event.key === "ArrowRight") api?.scrollNext()
        }}
      >
        <header className="flex items-center gap-2 border-b px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate font-mono text-base tabular">{current?.code}</DialogTitle>
            <p className="text-xs text-muted-foreground tabular">
              {[current ? formatSize(current.sizeW, current.sizeH) : null, index !== null ? `${index + 1} / ${images.length}` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {downloadHref && current && (
            <a href={downloadHref(current.code)} className={buttonVariants({ variant: "outline", size: "lg" })}>
              <DownloadIcon aria-hidden />
              Tải ảnh
            </a>
          )}
          <DialogClose render={<Button variant="ghost" size="icon-lg" aria-label="Đóng" />}>
            <XIcon aria-hidden />
          </DialogClose>
        </header>

        {open && (
          <Carousel setApi={setApi} opts={{ startIndex: index ?? 0, duration: 20 }} className="relative min-h-0 flex-1 *:data-[slot=carousel-content]:h-full">
            <CarouselContent className="ml-0 h-full">
              {images.map((image, i) => (
                <CarouselItem key={image.code} className="flex h-full items-center justify-center p-2 sm:p-6">
                  {image.mediumUrl ? (
                    // Only the open photo and its neighbours load; the rest wait until reached.
                    // eslint-disable-next-line @next/next/no-img-element -- signed full-size WebP, shown as-is
                    <img
                      src={Math.abs(i - (index ?? 0)) <= 1 ? image.mediumUrl : undefined}
                      alt={`${image.code}${image.sizeW !== null ? ` – ${formatSize(image.sizeW, image.sizeH)}` : ""}`}
                      width={image.width ?? undefined}
                      height={image.height ?? undefined}
                      draggable={false}
                      className="max-h-full max-w-full object-contain select-none"
                    />
                  ) : (
                    <ImageOffIcon aria-hidden className="size-10 text-muted-foreground" />
                  )}
                </CarouselItem>
              ))}
            </CarouselContent>
            <Button
              variant="outline"
              size="icon-lg"
              className="absolute top-1/2 left-4 hidden -translate-y-1/2 rounded-full sm:inline-flex"
              disabled={index === 0}
              onClick={() => api?.scrollPrev()}
              aria-label="Ảnh trước"
            >
              <ChevronLeftIcon aria-hidden />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              className="absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-full sm:inline-flex"
              disabled={index === images.length - 1}
              onClick={() => api?.scrollNext()}
              aria-label="Ảnh sau"
            >
              <ChevronRightIcon aria-hidden />
            </Button>
          </Carousel>
        )}
      </DialogContent>
    </Dialog>
  )
}
