import { downloadZip } from "client-zip"

import type { SelectedImage } from "@/lib/selection/selection"
import { isWebpName, jpgName, responseToJpeg } from "@/lib/zip/to-jpeg"
import { SIGN_BATCH_MAX, signedFilesResponseSchema, type SignedFile, type ZipVariant } from "@/lib/zip/signed-files"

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

/** Signs one batch (≤ SIGN_BATCH_MAX) of files; each returned file's `id` matches its item's `id`. */
export type ZipSigner = (batch: readonly SelectedImage[], variant: ZipVariant, signal: AbortSignal) => Promise<SignedFile[]>

type ZipOptions = {
  variant: ZipVariant
  signal: AbortSignal
  onProgress: (done: number, total: number) => void
  sign?: ZipSigner
}

async function postForUrls(url: string, body: unknown, signal: AbortSignal): Promise<SignedFile[]> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) throw new Error(`Signing failed (HTTP ${response.status})`)
  return signedFilesResponseSchema.parse(await response.json()).files
}

/** Staff: library images by id (session required). */
export const signLibraryBatch: ZipSigner = (batch, variant, signal) =>
  postForUrls("/api/download", { ids: batch.map((item) => item.id), variant }, signal)

/** Customers: the images of a share link by code; files come back with `id` = code. */
export function shareSigner(token: string): ZipSigner {
  return (batch, variant, signal) =>
    postForUrls(`/s/${encodeURIComponent(token)}/download`, { codes: batch.map((item) => item.code), variant }, signal)
}

export async function writeImagesZip(items: readonly SelectedImage[], target: ZipTarget, options: ZipOptions): Promise<ZipResult> {
  const { variant, signal, onProgress, sign = signLibraryBatch } = options
  const skipped: string[] = []
  let saved = 0

  async function* entries() {
    for (let start = 0; start < items.length; start += SIGN_BATCH_MAX) {
      const batch = items.slice(start, start + SIGN_BATCH_MAX)
      const files = await sign(batch, variant, signal)
      const signedIds = new Set(files.map((file) => file.id))
      for (const item of batch) if (!signedIds.has(item.id)) skipped.push(item.code)
      for (const file of files) {
        onProgress(saved + skipped.length, items.length)
        const response = await fetch(file.url, { signal })
        if (!response.ok || !response.body) {
          skipped.push(file.code)
          continue
        }
        // WebP becomes JPG so the files open everywhere (Zalo, Word, older phones).
        if (isWebpName(file.name)) {
          try {
            const jpeg = await responseToJpeg(response)
            saved++
            yield { name: jpgName(file.name), input: jpeg, lastModified: new Date() }
            continue
          } catch {
            // The body is already consumed, so report the photo as skipped.
            skipped.push(file.code)
            continue
          }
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

/** One photo needs no archive: sign it, convert WebP to JPG like the ZIP does, and save the plain file. */
export async function downloadSingleImage(item: SelectedImage, options: Omit<ZipOptions, "onProgress">): Promise<ZipResult> {
  const { variant, signal, sign = signLibraryBatch } = options
  const [file] = await sign([item], variant, signal)
  if (!file) return { saved: 0, skipped: [item.code] }
  const response = await fetch(file.url, { signal })
  if (!response.ok) return { saved: 0, skipped: [item.code] }

  const webp = isWebpName(file.name)
  const blob = webp ? await responseToJpeg(response) : await response.blob()
  if (signal.aborted) throw signal.reason
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = webp ? jpgName(file.name) : file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return { saved: 1, skipped: [] }
}
