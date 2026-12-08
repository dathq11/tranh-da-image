/**
 * Real image type from magic bytes (rule.md §7): never trust the extension or the
 * browser's `file.type`. Pure; works on the first 16 bytes.
 */

export const ACCEPTED_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic"] as const
export type AcceptedMime = (typeof ACCEPTED_MIME)[number]

export const MAX_FILE_BYTES = 25 * 1024 * 1024
export const MAX_FILES_PER_BATCH = 200
export const SNIFF_BYTES = 16

/** ISO-BMFF brands of HEIC/HEIF stills (iPhone, Samsung). AVIF is not accepted. */
const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"])

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end))
}

export function sniffImageType(bytes: Uint8Array): AcceptedMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg"
  if (
    bytes.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, i) => bytes[i] === value)
  ) {
    return "image/png"
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "image/webp"
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === "ftyp" && HEIC_BRANDS.has(ascii(bytes, 8, 12))) return "image/heic"
  return null
}

export const EXTENSION_FOR: Record<AcceptedMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
}

/** Quick pre-check on the file name for the dropzone (the bytes are checked afterwards). */
export function hasAcceptedExtension(name: string): boolean {
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(name)
}

/** Content-Type for the staging upload: the bucket only accepts image MIME types, and
 * some browsers leave `file.type` empty for HEIC. The server sniffs the bytes anyway. */
export function uploadContentType(file: { name: string; type: string }): string {
  if ((ACCEPTED_MIME as readonly string[]).includes(file.type) || file.type === "image/heif") return file.type
  const ext = /\.([a-z]+)$/i.exec(file.name)?.[1]?.toLowerCase()
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg"
  if (ext === "png" || ext === "webp") return `image/${ext}`
  return "image/heic"
}
