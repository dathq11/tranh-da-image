import { DATE_PRESETS, type DatePreset, type GalleryFilters, type SizeTarget } from "@/lib/filters/schema"

/**
 * All library filter logic (rule.md §6). `buildFilterOps` is pure and unit-tested;
 * `applyFilterOps` maps the ops onto a PostgREST query builder.
 */

export type FilterOp =
  | { kind: "filter"; column: string; operator: string; value: string }
  /** PostgREST logic tree body for `or=(…)`. Several `or` params are ANDed together. */
  | { kind: "or"; expr: string }

export const VIETNAM_TIME_ZONE = "Asia/Ho_Chi_Minh"

const MAX_SEARCH_TOKENS = 5
const MAX_TOKEN_LENGTH = 50

// ---------------------------------------------------------------------------
// Value encoding
// ---------------------------------------------------------------------------

/** Postgres array literal with every element quoted: tags may hold spaces or commas. */
export function pgArray(values: string[]): string {
  return `{${values.map((value) => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join(",")}}`
}

/** PostgREST `in.(…)` list with quoted values. */
export function pgInList(values: string[]): string {
  return `(${values.map((value) => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join(",")})`
}

/** One decimal place, never negative: avoids `119.99999999` in URLs and impossible bounds. */
function cm(value: number): number {
  return Math.max(0, Math.round(value * 10) / 10)
}

// ---------------------------------------------------------------------------
// Text search: case- and accent-insensitive (matches Postgres unaccent(lower(…)))
// ---------------------------------------------------------------------------

/** "Đá  Vân-Mây" → ["da", "van-may"]. Mirrors the generated `search_text` column. */
export function normalizeSearch(text: string): string[] {
  const folded = text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    // Wildcards would let a user widen the pattern; they carry no meaning in codes or notes.
    .replace(/[*%_\\]/g, " ")
  const tokens = folded.split(/\s+/).filter(Boolean).map((token) => token.slice(0, MAX_TOKEN_LENGTH))
  return [...new Set(tokens)].slice(0, MAX_SEARCH_TOKENS)
}

/** Every token must appear (AND); a substring match also covers code prefixes ("td-12" → TD-12…). */
function searchOps(q: string): FilterOp[] {
  return normalizeSearch(q).map((token) => ({
    kind: "filter",
    column: "search_text",
    operator: "ilike",
    value: `*${token}*`,
  }))
}

// ---------------------------------------------------------------------------
// Size
// ---------------------------------------------------------------------------

type Bounds = { min: number | null; max: number | null }
type Condition = { column: string; operator: "gte" | "lte"; value: number }

function boundConditions(column: string, { min, max }: Bounds): Condition[] {
  const conditions: Condition[] = []
  if (min !== null) conditions.push({ column, operator: "gte", value: cm(min) })
  if (max !== null) conditions.push({ column, operator: "lte", value: cm(max) })
  return conditions
}

function sizeConditions(width: Bounds, height: Bounds): Condition[] {
  return [...boundConditions("size_w_cm", width), ...boundConditions("size_h_cm", height)]
}

/** `a.gte.1` or `and(a.gte.1,b.lte.2)` inside a logic tree. */
function allOf(conditions: Condition[]): string {
  const parts = conditions.map(({ column, operator, value }) => `${column}.${operator}.${value}`)
  return parts.length === 1 ? parts[0]! : `and(${parts.join(",")})`
}

/**
 * rule.md §6: `(w ∈ W±t ∧ h ∈ H±t) ∨ (w ∈ H±t ∧ h ∈ W±t)` when rotation is allowed.
 * Several presets are alternatives, so they share one `or`.
 */
export function sizeTargetsExpr(targets: SizeTarget[], tolerance: number, rotate: boolean): string | null {
  const around = (side: number): Bounds => ({ min: side - tolerance, max: side + tolerance })
  const parts = new Set<string>()
  for (const { w, h } of targets) {
    parts.add(allOf(sizeConditions(around(w), around(h))))
    if (rotate) parts.add(allOf(sizeConditions(around(h), around(w))))
  }
  return parts.size > 0 ? [...parts].join(",") : null
}

/** Rộng/Cao min–max. With rotation the bounds also match the swapped sides. */
export function sizeRangeOps(
  { wmin, wmax, hmin, hmax }: Pick<GalleryFilters, "wmin" | "wmax" | "hmin" | "hmax">,
  rotate: boolean
): FilterOp[] {
  const width: Bounds = { min: wmin, max: wmax }
  const height: Bounds = { min: hmin, max: hmax }
  const normal = sizeConditions(width, height)
  if (normal.length === 0) return []

  const swapped = sizeConditions(height, width)
  if (rotate && allOf(swapped) !== allOf(normal)) {
    return [{ kind: "or", expr: `${allOf(normal)},${allOf(swapped)}` }]
  }
  return normal.map(({ column, operator, value }) => ({ kind: "filter", column, operator, value: String(value) }))
}

// ---------------------------------------------------------------------------
// Dates (posted_at is a calendar date in Asia/Ho_Chi_Minh)
// ---------------------------------------------------------------------------

/** "yyyy-MM-dd" for `now` as seen in Vietnam, regardless of the device's timezone. */
export function todayInVietnam(now: Date): string {
  // en-CA formats as yyyy-MM-dd.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: VIETNAM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function presetRange(preset: DatePreset, today: string): { from: string; to: string } {
  switch (preset) {
    case "today":
      return { from: today, to: today }
    case "7d":
      return { from: addDays(today, -6), to: today }
    case "30d":
      return { from: addDays(today, -29), to: today }
    case "year":
      return { from: `${today.slice(0, 4)}-01-01`, to: today }
  }
}

/** A preset wins over a custom range; a reversed custom range is swapped rather than empty. */
export function resolveDateRange(
  { d, from, to }: Pick<GalleryFilters, "d" | "from" | "to">,
  today: string
): { from: string | null; to: string | null } {
  if (d && (DATE_PRESETS as readonly string[]).includes(d)) return presetRange(d, today)
  if (from && to && from > to) return { from: to, to: from }
  return { from, to }
}

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

export function buildFilterOps(filters: GalleryFilters, { today }: { today: string }): FilterOp[] {
  const ops: FilterOp[] = [...searchOps(filters.q)]

  if (filters.colors.length > 0) {
    // rule.md §6: any → colors && $1, all → colors @> $1.
    ops.push({
      kind: "filter",
      column: "colors",
      operator: filters.cm === "all" ? "cs" : "ov",
      value: pgArray(filters.colors),
    })
  }
  if (filters.nocolor) ops.push({ kind: "filter", column: "colors", operator: "eq", value: "{}" })

  const targets = sizeTargetsExpr(filters.kt, filters.tol, filters.rot)
  if (targets) ops.push({ kind: "or", expr: targets })
  ops.push(...sizeRangeOps(filters, filters.rot))
  if (filters.nosize) ops.push({ kind: "or", expr: "size_w_cm.is.null,size_h_cm.is.null" })

  if (filters.o) ops.push({ kind: "filter", column: "orientation", operator: "eq", value: filters.o })

  const range = resolveDateRange(filters, today)
  if (range.from) ops.push({ kind: "filter", column: "posted_at", operator: "gte", value: range.from })
  if (range.to) ops.push({ kind: "filter", column: "posted_at", operator: "lte", value: range.to })

  if (filters.type.length > 0) {
    ops.push({ kind: "filter", column: "stone_type", operator: "in", value: pgInList(filters.type) })
  }
  if (filters.tags.length > 0) {
    ops.push({ kind: "filter", column: "tags", operator: "ov", value: pgArray(filters.tags) })
  }
  return ops
}

type FilterableQuery<Q> = {
  filter(column: string, operator: string, value: unknown): Q
  or(filters: string): Q
}

export function applyFilterOps<Q extends FilterableQuery<Q>>(query: Q, ops: FilterOp[]): Q {
  return ops.reduce(
    (current, op) => (op.kind === "or" ? current.or(op.expr) : current.filter(op.column, op.operator, op.value)),
    query
  )
}
