/**
 * Copies a photo to the clipboard as PNG (the only image type every browser's clipboard
 * accepts), so staff can paste it straight into Zalo. The ClipboardItem gets a *promise*
 * so Safari keeps the user gesture while the image is fetched and converted.
 */

export class ClipboardUnsupportedError extends Error {
  constructor() {
    super("Clipboard images are not supported")
    this.name = "ClipboardUnsupportedError"
  }
}

async function toPng(url: string): Promise<Blob> {
  const response = await fetch(url, { credentials: "same-origin" })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const blob = await response.blob()
  if (blob.type === "image/png") return blob
  const bitmap = await createImageBitmap(blob)
  try {
    const canvas = document.createElement("canvas")
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext("2d")
    if (!context) throw new Error("No 2D context")
    context.drawImage(bitmap, 0, 0)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((png) => (png ? resolve(png) : reject(new Error("PNG encoding failed"))), "image/png")
    )
  } finally {
    bitmap.close()
  }
}

export async function copyImageToClipboard(url: string): Promise<void> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) throw new ClipboardUnsupportedError()
  await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(url) })])
}
