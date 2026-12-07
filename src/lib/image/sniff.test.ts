import { describe, expect, it } from "vitest"

import { hasAcceptedExtension, sniffImageType, uploadContentType } from "@/lib/image/sniff"

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((part) => (typeof part === "string" ? [...part].map((c) => c.charCodeAt(0)) : part)))

describe("sniffImageType", () => {
  it.each([
    ["jpeg", bytes([0xff, 0xd8, 0xff, 0xe1]), "image/jpeg"],
    ["png", bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"],
    ["webp", bytes("RIFF", [0, 0, 0, 0], "WEBP"), "image/webp"],
    ["heic (iPhone)", bytes([0, 0, 0, 0x18], "ftypheic"), "image/heic"],
    ["heif mif1", bytes([0, 0, 0, 0x18], "ftypmif1"), "image/heic"],
  ])("%s", (_, input, expected) => {
    expect(sniffImageType(input)).toBe(expected)
  })

  it.each([
    ["avif", bytes([0, 0, 0, 0x18], "ftypavif")],
    ["gif", bytes("GIF89a")],
    ["pdf renamed .jpg", bytes("%PDF-1.7")],
    ["svg", bytes("<svg xmlns=")],
    ["empty", bytes()],
    ["truncated jpeg", bytes([0xff, 0xd8])],
  ])("rejects %s", (_, input) => {
    expect(sniffImageType(input)).toBeNull()
  })
})

describe("hasAcceptedExtension", () => {
  it("accepts the four formats, any case", () => {
    expect(["a.JPG", "b.jpeg", "c.png", "d.webp", "e.HEIC", "f.heif"].every(hasAcceptedExtension)).toBe(true)
    expect(["a.gif", "b.pdf", "jpg", "c.jpg.exe"].some(hasAcceptedExtension)).toBe(false)
  })
})

describe("uploadContentType", () => {
  it("keeps a known browser type and falls back to the extension", () => {
    expect(uploadContentType({ name: "a.jpg", type: "image/jpeg" })).toBe("image/jpeg")
    expect(uploadContentType({ name: "IMG_1.HEIC", type: "" })).toBe("image/heic")
    expect(uploadContentType({ name: "x.JPEG", type: "" })).toBe("image/jpeg")
    expect(uploadContentType({ name: "x.webp", type: "application/octet-stream" })).toBe("image/webp")
  })
})
