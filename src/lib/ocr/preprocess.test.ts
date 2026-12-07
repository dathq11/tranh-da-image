import { describe, expect, it } from "vitest"

import { brightTextMask, grayscaleStretch, passGeometry, toImageFraction } from "@/lib/ocr/preprocess"
import { sizesFromLines } from "@/lib/ocr/read-lines"
import { createLimiter } from "@/lib/upload/limiter"

describe("passGeometry", () => {
  it("full pass caps width at 1600 and keeps the ratio", () => {
    expect(passGeometry("full", 4000, 3000)).toEqual({ sx: 0, sy: 0, sw: 4000, sh: 3000, dw: 1600, dh: 1200 })
    expect(passGeometry("full", 1080, 1212).dw).toBe(1080)
  })

  it("bottom passes take the lower 40%, upscaled 2× (max 2400 px wide)", () => {
    expect(passGeometry("bottom", 1080, 1000)).toEqual({ sx: 0, sy: 600, sw: 1080, sh: 400, dw: 2160, dh: 800 })
    expect(passGeometry("bright", 4000, 3000).dw).toBe(2400)
  })
})

describe("pixel filters", () => {
  it("grayscaleStretch maps the darkest/lightest to 0/255", () => {
    const data = new Uint8ClampedArray([100, 100, 100, 255, 150, 150, 150, 255])
    grayscaleStretch(data)
    expect([data[0], data[4]]).toEqual([0, 255])
  })

  it("brightTextMask turns white text black and the rest white", () => {
    const data = new Uint8ClampedArray([250, 250, 250, 255, 120, 90, 60, 255])
    brightTextMask(data)
    expect([...data]).toEqual([0, 0, 0, 255, 255, 255, 255, 255])
  })
})

describe("toImageFraction / sizesFromLines", () => {
  const geometry = passGeometry("bottom", 1000, 1000)

  it("maps a box from the 2× bottom crop back to the photo", () => {
    expect(toImageFraction({ x0: 200, y0: 400, x1: 1000, y1: 600 }, geometry, 1000, 1000)).toEqual({
      x: 0.1,
      y: 0.8,
      w: 0.4,
      h: 0.1,
    })
  })

  it("uses the line confidence and keeps the best line per size", () => {
    const result = sizesFromLines(
      [
        { text: "— ee ——", confidence: 20, bbox: { x0: 0, y0: 0, x1: 10, y1: 10 } },
        { text: "Cao 268. Rông 336", confidence: 93, bbox: { x0: 200, y0: 400, x1: 1000, y1: 600 } },
        { text: "336x268", confidence: 40, bbox: { x0: 0, y0: 0, x1: 10, y1: 10 } },
      ],
      geometry,
      1000,
      1000
    )
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ w: 336, h: 268, confidence: 0.93, box: { y: 0.8 } })
  })
})

describe("createLimiter", () => {
  it("never runs more than N tasks at once and keeps order", async () => {
    const run = createLimiter(3)
    let active = 0
    let peak = 0
    const started: number[] = []
    const task = (i: number) => async () => {
      started.push(i)
      active += 1
      peak = Math.max(peak, active)
      await new Promise((r) => setTimeout(r, 5))
      active -= 1
      return i
    }
    const results = await Promise.all([0, 1, 2, 3, 4, 5, 6].map((i) => run(task(i))))
    expect(results).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(started).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(peak).toBe(3)
  })

  it("keeps going after a failure", async () => {
    const run = createLimiter(1)
    await expect(run(() => Promise.reject(new Error("x")))).rejects.toThrow("x")
    await expect(run(() => Promise.resolve(1))).resolves.toBe(1)
  })
})
