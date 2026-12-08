import { describe, expect, it } from "vitest"

import { isWebpName, jpgName } from "@/lib/zip/to-jpeg"

describe("zip file names", () => {
  it("turns .webp into .jpg and leaves other names alone", () => {
    expect(jpgName("TD-000016.webp")).toBe("TD-000016.jpg")
    expect(jpgName("TD-000016.WEBP")).toBe("TD-000016.jpg")
    expect(jpgName("TD-000016.png")).toBe("TD-000016.png")
  })

  it("detects webp names", () => {
    expect(isWebpName("a.webp")).toBe(true)
    expect(isWebpName("a.jpg")).toBe(false)
  })
})
