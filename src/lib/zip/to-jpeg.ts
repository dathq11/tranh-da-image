/**
 * Zalo, Word and most customers' phones handle JPG better than WebP, so WebP files are converted
 * while they stream into the ZIP (one file in memory at a time).
 */

const JPEG_QUALITY = 0.92

export function isWebpName(name: string): boolean {
  return /\.webp$/i.test(name)
}

export function jpgName(name: string): string {
  return name.replace(/\.webp$/i, ".jpg")
}

/** Re-encodes an image response as JPEG on a white background (JPEG has no transparency). */
export async function responseToJpeg(response: Response): Promise<Blob> {
  const bitmap = await createImageBitmap(await response.blob())
  try {
    const canvas = document.createElement("canvas")
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Canvas unavailable")
    context.fillStyle = "#fff"
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("JPEG encoding failed"))), "image/jpeg", JPEG_QUALITY)
    )
  } finally {
    bitmap.close()
  }
}
