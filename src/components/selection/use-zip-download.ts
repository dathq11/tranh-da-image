"use client"

import * as React from "react"

import { toast } from "@/components/ui/toast"
import { todayInVietnam } from "@/lib/date/vietnam"
import type { SelectedImage } from "@/lib/selection/selection"
import { downloadSingleImage, openZipTarget, writeImagesZip, zipFileName, type ZipSigner } from "@/lib/zip/download-zip"
import type { ZipVariant } from "@/lib/zip/signed-files"

export type ZipProgress = { done: number; total: number } | null

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError"

/** "Tải ZIP" with per-file progress and cancel (rule.md §10: bulk actions show progress). */
export function useZipDownload(sign?: ZipSigner) {
  const [progress, setProgress] = React.useState<ZipProgress>(null)
  const controller = React.useRef<AbortController | null>(null)

  const start = React.useCallback(async (items: readonly SelectedImage[], variant: ZipVariant) => {
    if (controller.current || items.length === 0) return
    const [only] = items
    const single = items.length === 1 && only !== undefined
    // The save dialog must open before anything else is awaited (user gesture).
    const target = single ? null : await openZipTarget(zipFileName(items.length, todayInVietnam(new Date())))
    if (!single && !target) return

    const abort = new AbortController()
    controller.current = abort
    setProgress({ done: 0, total: items.length })
    try {
      // A single photo is saved as a plain file, no archive.
      const result =
        single && only
          ? await downloadSingleImage(only, { variant, sign, signal: abort.signal })
          : await writeImagesZip(items, target!, {
              variant,
              sign,
              signal: abort.signal,
              onProgress: (done, total) => setProgress({ done, total }),
            })
      if (result.skipped.length > 0) {
        toast.add({
          type: "warning",
          title: `Đã tải ${result.saved}/${items.length} ảnh`,
          description: `Không tải được: ${result.skipped.slice(0, 5).join(", ")}${result.skipped.length > 5 ? "…" : ""}. Ảnh có thể đã bị xoá.`,
        })
      } else {
        toast.add({ type: "success", title: single ? "Đã tải ảnh" : `Đã tải ${result.saved} ảnh (ZIP)` })
      }
    } catch (error) {
      if (abort.signal.aborted || isAbort(error)) {
        toast.add({ title: "Đã huỷ tải" })
      } else {
        console.error("[zip] download failed", error instanceof Error ? error.name : "unknown")
        toast.add({ type: "error", title: single ? "Không tải được ảnh" : "Không tải được ZIP", description: "Kiểm tra mạng rồi thử lại." })
      }
    } finally {
      controller.current = null
      setProgress(null)
    }
  }, [sign])

  const cancel = React.useCallback(() => controller.current?.abort(), [])

  React.useEffect(() => () => controller.current?.abort(), [])

  return { progress, start, cancel }
}
