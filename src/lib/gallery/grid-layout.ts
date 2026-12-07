export const THUMB_SIZES = ["S", "M", "L"] as const
export type ThumbSize = (typeof THUMB_SIZES)[number]

/** design.md §4.1: minimum cell width per size. */
export const THUMB_MIN_WIDTH: Record<ThumbSize, number> = { S: 160, M: 220, L: 300 }

export const THUMB_SIZE_LABELS: Record<ThumbSize, string> = { S: "Nhỏ", M: "Vừa", L: "Lớn" }

/** Below this container width we are on a phone and keep at least 2 columns (except L). */
const PHONE_MAX_WIDTH = 600

/**
 * Number of grid columns that fit `width` with cells of at least the size's
 * minimum width. Phones keep two columns for S/M so more stones fit on screen;
 * L may drop to one large column.
 */
export function columnsFor(width: number, size: ThumbSize, gap: number): number {
  if (width <= 0) return 1
  const fit = Math.floor((width + gap) / (THUMB_MIN_WIDTH[size] + gap))
  const minimum = width < PHONE_MAX_WIDTH && size !== "L" ? 2 : 1
  return Math.max(minimum, fit)
}

/** Groups a flat list into rows of `columns` items for row virtualisation. */
export function rowCount(itemCount: number, columns: number): number {
  return Math.ceil(itemCount / Math.max(1, columns))
}
