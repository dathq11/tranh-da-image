/** Library URL for a free-text search; the library reads `q` via nuqs. */
export function searchHref(query: string): string {
  const q = query.trim()
  return q ? `/?q=${encodeURIComponent(q)}` : "/"
}

/** Avatar initials: first letter of the first and last word ("Nguyễn Thị Lan" → "NL"). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : ""
  return (first + last).toUpperCase() || "?"
}
