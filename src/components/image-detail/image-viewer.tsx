"use client"

import { ImageOffIcon, Maximize2Icon, MinusIcon, PlusIcon } from "lucide-react"
import * as React from "react"

import { useZoomPan, MAX_SCALE } from "@/components/image-detail/use-zoom-pan"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/** Above this zoom the 1600 px WebP gets soft: swap in the original (rule.md §3: only on zoom). */
const ORIGINAL_AT_SCALE = 1.5

type ImageViewerProps = {
  mediumUrl: string | null
  /** Same-origin route that redirects to a 5-minute signed URL of the original. */
  originalUrl: string
  alt: string
  width: number | null
  height: number | null
}

/** design.md §7: large photo with zoom/pan (wheel, drag, pinch, double-click). No filters applied. */
export function ImageViewer({ mediumUrl, originalUrl, alt, width, height }: ImageViewerProps) {
  const { ref, transform, handlers, zoomBy, reset } = useZoomPan()
  const [original, setOriginal] = React.useState<"idle" | "loading" | "ready" | "failed">("idle")
  const zoomed = transform.scale > 1

  // Start loading the original the first time the user zooms in past the threshold.
  if (original === "idle" && transform.scale >= ORIGINAL_AT_SCALE) setOriginal("loading")

  const src = original === "ready" ? originalUrl : mediumUrl

  return (
    <div className="relative overflow-hidden rounded-xl border bg-surface-muted">
      <div
        ref={ref}
        {...handlers}
        role="img"
        aria-label={alt}
        className={cn(
          "relative flex h-[55dvh] max-h-176 touch-none lg:h-[70dvh] items-center justify-center select-none",
          zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        )}
      >
        {original === "loading" && (
          // Hidden preloader: swap to the original only once it has fully loaded (no flash).
          // eslint-disable-next-line @next/next/no-img-element -- preloads the signed original
          <img
            src={originalUrl}
            alt=""
            hidden
            onLoad={() => setOriginal("ready")}
            onError={() => setOriginal("failed")}
          />
        )}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- zoomable viewer with a signed URL; next/image would re-encode
          <img
            src={src}
            alt=""
            draggable={false}
            width={width ?? undefined}
            height={height ?? undefined}
            className="max-h-full max-w-full object-contain will-change-transform"
            style={{ transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})` }}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <ImageOffIcon aria-hidden className="size-8" />
            Không tải được ảnh
          </div>
        )}
      </div>

      <div className="absolute right-3 bottom-3 flex items-center gap-2">
        {original === "loading" && (
          <span className="flex items-center gap-1.5 rounded-md bg-surface/90 px-2 py-1 text-xs text-muted-foreground">
            <Spinner className="size-3" />
            Đang tải ảnh gốc…
          </span>
        )}
        <ButtonGroup aria-label="Thu phóng" className="rounded-md bg-surface/90 shadow-sm">
          <Button variant="outline" size="icon" aria-label="Thu nhỏ" disabled={!zoomed} onClick={() => zoomBy(1 / 1.5)}>
            <MinusIcon aria-hidden />
          </Button>
          <Button variant="outline" size="icon" aria-label="Phóng to" disabled={transform.scale >= MAX_SCALE} onClick={() => zoomBy(1.5)}>
            <PlusIcon aria-hidden />
          </Button>
          <Button variant="outline" size="icon" aria-label="Vừa khung" disabled={!zoomed} onClick={reset}>
            <Maximize2Icon aria-hidden />
          </Button>
        </ButtonGroup>
      </div>
    </div>
  )
}
