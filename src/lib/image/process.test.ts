import sharp from "sharp"
import { describe, expect, it } from "vitest"

import { ImageDecodeError, MEDIUM_PX, ORIGINAL_MAX_PX, THUMB_PX, processImage } from "@/lib/image/process"

/** 3000×2000 JPEG whose EXIF says "rotate 90°" and carries GPS. */
async function phoneJpeg() {
  return sharp({ create: { width: 3000, height: 2000, channels: 3, background: { r: 200, g: 190, b: 170 } } })
    .withExif({ IFD0: { Make: "Phone" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "10/1 46/1 0/1" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer()
}

describe("processImage", () => {
  it("fixture carries EXIF orientation", async () => {
    const meta = await sharp(await phoneJpeg()).metadata()
    expect([meta.orientation, Boolean(meta.exif)]).toEqual([6, true])
  })

  it("orients, strips EXIF/GPS and builds WebP derivatives", async () => {
    const result = await processImage(await phoneJpeg(), "image/jpeg")

    // Orientation 6 = rotated 90°: portrait after auto-orient.
    expect([result.width, result.height]).toEqual([2000, 3000])
    const original = await sharp(result.original.buffer).metadata()
    expect(original.format).toBe("jpeg")
    expect(original.exif).toBeUndefined()
    expect(original.orientation).toBeUndefined()

    const medium = await sharp(result.medium.buffer).metadata()
    const thumb = await sharp(result.thumb.buffer).metadata()
    expect([medium.format, Math.max(medium.width!, medium.height!)]).toEqual(["webp", MEDIUM_PX])
    expect([thumb.format, Math.max(thumb.width!, thumb.height!)]).toEqual(["webp", THUMB_PX])
    expect(result.blurhash).toMatch(/^[0-9A-Za-z#$%*+,\-.:;=?@[\]^_{|}~]{20,}$/)
  })

  it("stores PNG as JPEG and never enlarges small images", async () => {
    const png = await sharp({ create: { width: 300, height: 200, channels: 4, background: "#888" } }).png().toBuffer()
    const result = await processImage(png, "image/png")
    expect([result.original.ext, result.original.mime]).toEqual(["jpg", "image/jpeg"])
    expect((await sharp(result.original.buffer).metadata()).width).toBe(300)
    expect((await sharp(result.medium.buffer).metadata()).width).toBe(300)
  })

  it("caps the stored original at 3000px on the long side", async () => {
    const big = await sharp({ create: { width: 6000, height: 4000, channels: 3, background: "#a98" } }).jpeg().toBuffer()
    const result = await processImage(big, "image/jpeg")
    expect([result.width, result.height]).toEqual([ORIGINAL_MAX_PX, 2000])
    const meta = await sharp(result.original.buffer).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(["jpeg", ORIGINAL_MAX_PX, 2000])
  })

  it("wraps decode failures", async () => {
    await expect(processImage(Buffer.from("not an image"), "image/jpeg")).rejects.toBeInstanceOf(ImageDecodeError)
  })
})
