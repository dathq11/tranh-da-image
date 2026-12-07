const sizeFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })
const countFormatter = new Intl.NumberFormat("vi-VN")

export const ORIENTATION_LABELS: Record<string, string> = {
  ngang: "Ngang",
  doc: "Dọc",
  vuong: "Vuông",
}

/** "120 × 240 cm"; null when either side is unknown. */
export function formatSize(w: number | null, h: number | null): string | null {
  if (w === null || h === null) return null
  return `${sizeFormatter.format(w)} × ${sizeFormatter.format(h)} cm`
}

export function formatOrientation(value: string | null): string | null {
  if (value === null) return null
  return ORIENTATION_LABELS[value] ?? null
}

/**
 * `posted_at` is a Postgres `date` ("YYYY-MM-DD"), already in Asia/Ho_Chi_Minh.
 * Reformat the string directly — going through `Date` would shift it by timezone.
 */
export function formatPostedAt(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return value
  const [, y, m, d] = match
  return `${d}/${m}/${y}`
}

export function formatCount(value: number): string {
  return countFormatter.format(value)
}

/** design.md §11: alt = "{mã} – {màu} – {kích thước}". */
export function imageAlt(code: string, colorNames: string[], size: string | null): string {
  return [code, colorNames.join(", ") || null, size].filter(Boolean).join(" – ")
}
