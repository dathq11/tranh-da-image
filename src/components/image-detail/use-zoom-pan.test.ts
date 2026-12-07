import { describe, expect, it } from "vitest"

import { limitPan, zoomAt } from "@/components/image-detail/use-zoom-pan"

describe("zoomAt / limitPan", () => {
  const frame = { w: 1000, h: 600 }

  it("keeps the point under the cursor fixed while zooming", () => {
    const t = zoomAt({ scale: 1, x: 0, y: 0 }, 2, 200, 100, frame.w, frame.h)
    expect(t).toEqual({ scale: 2, x: -200, y: -100 })
    // The image point that was at (200, 100) is still there: 200 = x + 2 * 200.
    expect(t.x + 2 * 200).toBe(200)
  })

  it("clamps the scale to 1–6 and recentres at 1×", () => {
    expect(zoomAt({ scale: 2, x: -200, y: -100 }, 0.5, 0, 0, frame.w, frame.h)).toEqual({ scale: 1, x: 0, y: 0 })
    expect(zoomAt({ scale: 5, x: 0, y: 0 }, 50, 0, 0, frame.w, frame.h).scale).toBe(6)
  })

  it("never pans past the scaled edges", () => {
    expect(limitPan({ scale: 2, x: 900, y: -900 }, frame.w, frame.h)).toEqual({ scale: 2, x: 500, y: -300 })
  })
})
