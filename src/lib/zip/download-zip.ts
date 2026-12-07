import { downloadZip } from "client-zip"

import type { SelectedImage } from "@/lib/selection/selection"
import { SIGN_BATCH_MAX, signedFilesResponseSchema, type ZipVariant } from "@/lib/zip/signed-files"

/**
 * Streams the selected photos into a ZIP in the browser (rule.md §9: client-zip, never the whole
 * archive in memory where the browser can stream to disk). URLs are signed a batch at a time
 * just before they are fetched, so none expires on a long download.
 */

type SavePicker = (options: {
  suggestedName: string
  types: { description: string; accept: Record<string, string[]> }[]
}) => Promise<FileSystemFileHandle>

/** Where the archive goes: straight to a file (Chromium desktop) or an in-memory blob download. */
export type ZipTarget = { kind: "file"; writable: FileSystemWritableFileStream } | { kind: "blob"; fileName: string }

function savePicker(): SavePicker | null {
  if (typeof window === "undefined" || !("showSaveFilePicker" in window)) return null
  const picker: unknown = window.showSaveFilePicker
  return typeof picker === "function" ? (picker.bind(window) as SavePicker) : null
}

/**
 * Must be the first await of the click handler: the save dialog needs the user gesture.
 * Resolves null when the user cancels the dialog.
 */
export async function openZipTarget(fileName: string): Promise<ZipTarget | null> {
  const picker = savePicker()
  if (!picker) return { kind: "blob", fileName }
  try {
    const handle = await picker({ suggestedName: fileName, types: [{ description: "Tệp ZIP", accept: { "application/zip": [".zip"] } }] })
    return { kind: "file", writable: await handle.createWritable() }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null
    // SecurityError (lost gesture, iframe) and friends: fall back to a normal download.
    return { kind: "blob", fileName }
  }
}

export function zipFileName(count: number, today: string): string {
  return `mau-da-${today}-${count}-anh.zip`
}

export type ZipResult = { saved: number; skipped: string[] }

type ZipOptions = {
  variant: ZipVariant
  signal: AbortSignal
  onProgress: (done: number, total: number) => void
}

async function signBatch(ids: string[], variant: ZipVariant, signal: AbortSignal) {
  const response = await fetch("/api/download", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, variant }),
    signal,
  })
  if (!response.ok) throw new Error(`Signing failed (HTTP ${response.status})`)
  return signedFilesResponseSchema.parse(await response.json()).files
}

export async function writeImagesZip(items: readonly SelectedImage[], target: ZipTarget, options: ZipOptions): Promise<ZipResult> {
  const { variant, signal, onProgress } = options
  const skipped: string[] = []
  let saved = 0

  async function* entries() {
    for (let start = 0; start < items.length; start += SIGN_BATCH_MAX) {
      const batch = items.slice(start, start + SIGN_BATCH_MAX)
      const files = await signBatch(batch.map((item) => item.id), variant, signal)
      const signedIds = new Set(files.map((file) => file.id))
      for (const item of batch) if (!signedIds.has(item.id)) skipped.push(item.code)
      for (const file of files) {
        onProgress(saved + skipped.length, items.length)
        const response = await fetch(file.url, { signal })
        if (!response.ok || !response.body) {
          skipped.push(file.code)
          continue
        }
        saved++
        yield { name: file.name, input: response, lastModified: new Date() }
      }
    }
    onProgress(items.length, items.length)
  }

  const zip = downloadZip(entries())
  if (!zip.body) throw new Error("ZIP stream unavailable")

  if (target.kind === "file") {
    // On failure or cancel pipeTo aborts the writable, which discards the partial file.
    await zip.body.pipeTo(target.writable, { signal })
  } else {
    const blob = await new Response(zip.body).blob()
    if (signal.aborted) throw signal.reason
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = target.fileName
    link.click()
    // Give the browser time to start the download before releasing the blob.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  if (saved === 0) throw new Error("No file could be downloaded")
  return { saved, skipped }
}
