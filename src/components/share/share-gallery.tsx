"use client"

import { DownloadIcon } from "lucide-react"
import * as React from "react"

import { ImageThumb } from "@/components/gallery/image-thumb"
import { Brand } from "@/components/layout/brand"
import { ShareLightbox } from "@/components/share/share-lightbox"
import { useZipDownload } from "@/components/selection/use-zip-download"
import { Button, buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { todayInVietnam } from "@/lib/date/vietnam"
import { formatPostedAt, formatSize } from "@/lib/gallery/format"
import type { PublicShare } from "@/lib/shares/public"
import { shareSigner } from "@/lib/zip/download-zip"

type ShareGalleryProps = { token: string; share: PublicShare }

/** design.md §9: customer gallery opened from Zalo — mobile-first, no internal details. */
export function ShareGallery({ token, share }: ShareGalleryProps) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null)
  const sign = React.useMemo(() => shareSigner(token), [token])
  const zip = useZipDownload(sign)
  const { images, allowDownload } = share
  const downloadHref = React.useCallback(
    (code: string) => `/s/${encodeURIComponent(token)}/download?code=${encodeURIComponent(code)}`,
    [token]
  )
  const items = React.useMemo(() => images.map((image) => ({ id: image.code, code: image.code })), [images])

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-screen-xl flex-col gap-5 px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3">
          <Brand href={null} />
          <div>
            <h1 className="text-xl font-semibold text-balance sm:text-2xl">{share.title ?? "Mẫu tranh đá"}</h1>
            <p className="text-sm text-muted-foreground">
              {images.length} mẫu
              {share.expiresAt && ` · Xem được đến hết ${formatPostedAt(todayInVietnam(new Date(share.expiresAt)))}`}
            </p>
          </div>
        </div>
        {allowDownload && images.length > 0 && (
          <div className="flex items-center gap-2">
            {zip.progress ? (
              <>
                <Progress value={zip.progress.done} max={zip.progress.total} aria-label="Tiến độ tải" className="w-32" />
                <span role="status" className="text-sm text-muted-foreground tabular">
                  {zip.progress.done}/{zip.progress.total}
                </span>
                <Button variant="outline" size="lg" onClick={zip.cancel}>
                  Huỷ
                </Button>
              </>
            ) : (
              <Button size="lg" className="w-full sm:w-auto" onClick={() => void zip.start(items, "original")}>
                <DownloadIcon aria-hidden />
                {images.length === 1 ? "Tải ảnh" : `Tải tất cả (${images.length} ảnh)`}
              </Button>
            )}
          </div>
        )}
      </header>

      {images.length === 0 ? (
        <p className="rounded-lg border bg-surface p-6 text-center text-sm text-muted-foreground">
          Các mẫu trong link này không còn nữa. Vui lòng liên hệ nhân viên để nhận link mới.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {images.map((image, index) => {
            const size = formatSize(image.sizeW, image.sizeH)
            return (
              <li key={image.code} className="flex min-w-0 flex-col gap-2 rounded-lg border bg-surface p-1.5 sm:p-2">
                <Button
                  variant="ghost"
                  onClick={() => setOpenIndex(index)}
                  aria-label={`Xem lớn ${image.code}`}
                  className="block h-auto w-full p-0 hover:bg-transparent"
                >
                  <ImageThumb
                    src={image.thumbUrl}
                    alt={`${image.code}${size ? ` – ${size}` : ""}`}
                    blurhash={image.blurhash}
                    sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
                  />
                </Button>
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-semibold tabular">{image.code}</p>
                    <p className="truncate text-xs text-muted-foreground tabular">{size ?? "—"}</p>
                  </div>
                  {allowDownload && (
                    <a
                      href={downloadHref(image.code)}
                      aria-label={`Tải ảnh ${image.code}`}
                      className={buttonVariants({ variant: "ghost", size: "icon-lg", className: "shrink-0" })}
                    >
                      <DownloadIcon aria-hidden />
                    </a>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ShareLightbox
        images={images}
        index={openIndex}
        onIndexChange={setOpenIndex}
        downloadHref={allowDownload ? downloadHref : null}
      />
    </div>
  )
}
