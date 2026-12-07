import "server-only"

import { encode } from "blurhash"
import sharp, { type Sharp } from "sharp"

import type { AcceptedMime } from "@/lib/image/sniff"

/** rule.md §7: WebP derivatives at quality 80. */
const DERIVATIVE_QUALITY = 80
export const THUMB_PX = 400
export const MEDIUM_PX = 1600
/** Refuse decompression bombs: 120 MP is well above any phone camera. */
const MAX_INPUT_PIXELS = 120_000_000

export type ProcessedFile = { buffer: Buffer; mime: string; ext: string }

export type ProcessedImage = {
  original: ProcessedFile
  medium: ProcessedFile
  thumb: ProcessedFile
  width: number
  height: number
  blurhash: string
}

export class ImageDecodeError extends Error {
  constructor(readonly mime: AcceptedMime, cause: unknown) {
    super(`Cannot decode ${mime}`, { cause })
    this.name = "ImageDecodeError"
  }
}

/**
 * Server-side processing (rule.md §7):
 * - applies EXIF orientation, then drops all metadata (GPS included); ICC profile kept so colours stay true;
 * - keeps full resolution for the original; HEIC becomes JPEG;
 * - builds 1600px and 400px WebP plus a blurhash. Pixel sizes come from the decoded image, never the client.
 */
export async function processImage(input: Buffer, mime: AcceptedMime): Promise<ProcessedImage> {
  const source = () => sharp(input, { failOn: "error", limitInputPixels: MAX_INPUT_PIXELS }).rotate().keepIccProfile()

  try {
    const original = await encodeOriginal(source(), mime)
    const { width, height } = original

    const [medium, thumb, blurhash] = await Promise.all([
      toWebp(source(), MEDIUM_PX),
      toWebp(source(), THUMB_PX),
      blurhashOf(source()),
    ])

    return {
      original: { buffer: original.buffer, mime: original.mime, ext: original.ext },
      medium,
      thumb,
      width,
      height,
      blurhash,
    }
  } catch (error) {
    throw new ImageDecodeError(mime, error)
  }
}

async function encodeOriginal(image: Sharp, mime: AcceptedMime) {
  const encoded =
    mime === "image/png"
      ? { pipeline: image.png({ compressionLevel: 6 }), mime: "image/png", ext: "png" }
      : mime === "image/webp"
        ? { pipeline: image.webp({ quality: 92 }), mime: "image/webp", ext: "webp" }
        : { pipeline: image.jpeg({ quality: 92, mozjpeg: true }), mime: "image/jpeg", ext: "jpg" }
  const { data, info } = await encoded.pipeline.toBuffer({ resolveWithObject: true })
  return { buffer: data, mime: encoded.mime, ext: encoded.ext, width: info.width, height: info.height }
}

async function toWebp(image: Sharp, size: number): Promise<ProcessedFile> {
  const buffer = await image
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality: DERIVATIVE_QUALITY })
    .toBuffer()
  return { buffer, mime: "image/webp", ext: "webp" }
}

async function blurhashOf(image: Sharp): Promise<string> {
  const { data, info } = await image
    .resize({ width: 32, height: 32, fit: "inside" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return encode(new Uint8ClampedArray(data), info.width, info.height, 4, 3)
}
