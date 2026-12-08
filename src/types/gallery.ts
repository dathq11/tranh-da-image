import type { Tables } from "@/types/database"

/** Columns the library views need — Grid/Table never load ocr_text; note feeds the Table "Mô tả" column. */
export const GALLERY_COLUMNS =
  "id, code, title, thumb_path, blurhash, px_width, px_height, size_w_cm, size_h_cm, size_area, orientation, colors, stone_type, note, posted_at, created_at, created_by" as const

export type GalleryRow = Pick<
  Tables<"images">,
  | "id"
  | "code"
  | "title"
  | "thumb_path"
  | "blurhash"
  | "px_width"
  | "px_height"
  | "size_w_cm"
  | "size_h_cm"
  | "size_area"
  | "orientation"
  | "colors"
  | "stone_type"
  | "note"
  | "posted_at"
  | "created_at"
  | "created_by"
>

export type GalleryImage = GalleryRow & {
  /** Signed URL for the 400px WebP thumbnail (valid 1 hour); null if signing failed. */
  thumbUrl: string | null
}

export type ColorOption = Pick<Tables<"colors">, "slug" | "name_vi" | "hex">

/** Small reference tables loaded once on the server and passed to the client views. */
export type GalleryLookups = {
  colors: Record<string, ColorOption>
  stoneTypes: Record<string, string>
  profiles: Record<string, string>
}
