/// <reference lib="webworker" />

import { extractPalette, type PaletteEntry } from "@/lib/color/extract-palette"
import { brightTextMask, grayscaleStretch, passGeometry, type OcrPass, type PassGeometry } from "@/lib/ocr/preprocess"

/**
 * Off-main-thread image work for the upload review (rule.md §7): decode, palette from a
 * ~150 px copy, and the pre-processed canvases each OCR pass needs. Tesseract itself runs
 * in its own workers.
 */

export type AnalyzeRequest =
  | { id: number; kind: "palette"; file: Blob }
  | { id: number; kind: "ocr-pass"; file: Blob; pass: OcrPass }
  | { id: number; kind: "ai-image"; file: Blob }

export type AnalyzeResponse =
  | { id: number; ok: true; kind: "palette"; palette: PaletteEntry[]; width: number; height: number }
  | { id: number; ok: true; kind: "ocr-pass"; image: Blob; geometry: PassGeometry; width: number; height: number }
  | { id: number; ok: true; kind: "ai-image"; image: Blob }
  | { id: number; ok: false; error: string }

const PALETTE_WIDTH = 150
/** Long edge of the colour JPEG sent to the AI reader: printed labels stay legible, upload stays small. */
const AI_LONG_EDGE = 1280

declare const self: DedicatedWorkerGlobalScope

self.onmessage = async (event: MessageEvent<AnalyzeRequest>) => {
  const request = event.data
  try {
    // Browsers that cannot decode the format (HEIC outside Safari) throw here.
    const bitmap = await createImageBitmap(request.file)
    const { width, height } = bitmap
    try {
      if (request.kind === "palette") {
        const w = Math.min(PALETTE_WIDTH, width)
        const h = Math.max(1, Math.round((height * w) / width))
        const pixels = draw(bitmap, { sx: 0, sy: 0, sw: width, sh: height, dw: w, dh: h })
        post({ id: request.id, ok: true, kind: "palette", palette: extractPalette(pixels.data, w, h), width, height })
        return
      }

      if (request.kind === "ai-image") {
        const scale = Math.min(1, AI_LONG_EDGE / Math.max(width, height))
        const dw = Math.max(1, Math.round(width * scale))
        const dh = Math.max(1, Math.round(height * scale))
        const canvas = new OffscreenCanvas(dw, dh)
        const context = canvas.getContext("2d")
        if (!context) throw new Error("No 2D context")
        context.drawImage(bitmap, 0, 0, dw, dh)
        post({ id: request.id, ok: true, kind: "ai-image", image: await canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 }) })
        return
      }

      const geometry = passGeometry(request.pass, width, height)
      const canvas = new OffscreenCanvas(geometry.dw, geometry.dh)
      const context = canvas.getContext("2d", { willReadFrequently: true })
      if (!context) throw new Error("No 2D context")
      context.drawImage(bitmap, geometry.sx, geometry.sy, geometry.sw, geometry.sh, 0, 0, geometry.dw, geometry.dh)
      const pixels = context.getImageData(0, 0, geometry.dw, geometry.dh)
      if (request.pass === "bright") brightTextMask(pixels.data)
      else grayscaleStretch(pixels.data)
      context.putImageData(pixels, 0, 0)
      const image = await canvas.convertToBlob({ type: "image/png" })
      post({ id: request.id, ok: true, kind: "ocr-pass", image, geometry, width, height })
    } finally {
      bitmap.close()
    }
  } catch (error) {
    post({ id: request.id, ok: false, error: error instanceof Error ? error.name : "Error" })
  }
}

function draw(bitmap: ImageBitmap, g: PassGeometry): ImageData {
  const canvas = new OffscreenCanvas(g.dw, g.dh)
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) throw new Error("No 2D context")
  context.drawImage(bitmap, g.sx, g.sy, g.sw, g.sh, 0, 0, g.dw, g.dh)
  return context.getImageData(0, 0, g.dw, g.dh)
}

function post(message: AnalyzeResponse) {
  self.postMessage(message)
}
