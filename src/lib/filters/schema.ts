import {
  createLoader,
  createParser,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsFloat,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server"

/** Library sort orders (CLAUDE.md Phase 1 · 2). Lives on the URL so links reproduce the view. */
export const SORT_VALUES = ["newest", "oldest", "code", "size"] as const
export type SortValue = (typeof SORT_VALUES)[number]

export const SORT_LABELS: Record<SortValue, string> = {
  newest: "Mới nhất",
  oldest: "Cũ nhất",
  code: "Mã A → Z",
  size: "Kích thước nhỏ → lớn",
}

export const DEFAULT_SORT: SortValue = "newest"

export const sortParser = parseAsStringLiteral(SORT_VALUES).withDefault(DEFAULT_SORT)

// ---------------------------------------------------------------------------
// Filters (CLAUDE.md Phase 1 · 3, design.md §5, rule.md §6)
// ---------------------------------------------------------------------------

export const COLOR_MODES = ["any", "all"] as const
export type ColorMode = (typeof COLOR_MODES)[number]

export const TOLERANCES = [0, 2, 5, 10] as const
export type Tolerance = (typeof TOLERANCES)[number]

export const ORIENTATIONS = ["ngang", "doc", "vuong"] as const
export type Orientation = (typeof ORIENTATIONS)[number]

export const DATE_PRESETS = ["today", "7d", "30d", "year"] as const
export type DatePreset = (typeof DATE_PRESETS)[number]

export const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  today: "Hôm nay",
  "7d": "7 ngày",
  "30d": "30 ngày",
  year: "Năm nay",
}

/** A target product size in cm, Rộng × Cao. */
export type SizeTarget = { w: number; h: number }

/** Sides outside 5–500 cm are not real products (CLAUDE.md §7). */
export const SIZE_MIN_CM = 5
export const SIZE_MAX_CM = 500

const SIZE_PATTERN = /^(\d{1,3}(?:\.\d)?)x(\d{1,3}(?:\.\d)?)$/
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function parseSizeTarget(value: string): SizeTarget | null {
  const match = SIZE_PATTERN.exec(value.trim().toLowerCase())
  if (!match) return null
  const w = Number(match[1])
  const h = Number(match[2])
  if ([w, h].some((side) => side < SIZE_MIN_CM || side > SIZE_MAX_CM)) return null
  return { w, h }
}

export function serializeSizeTarget({ w, h }: SizeTarget): string {
  return `${w}x${h}`
}

/** "120x240" on the URL. */
const sizeTargetParser = createParser({
  parse: parseSizeTarget,
  serialize: serializeSizeTarget,
  eq: (a, b) => a.w === b.w && a.h === b.h,
})

/** Calendar date "yyyy-MM-dd". Kept as a string: going through Date would shift it by timezone. */
export function parseIsoDay(value: string): string | null {
  if (!ISO_DATE_PATTERN.test(value)) return null
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : value
}

const isoDayParser = createParser({ parse: parseIsoDay, serialize: (value: string) => value })

/** Size bound in cm; out-of-range values are dropped rather than clamped. */
const cmParser = createParser({
  parse: (value: string) => {
    const parsed = parseAsFloat.parse(value)
    return parsed !== null && parsed >= 0 && parsed <= SIZE_MAX_CM ? parsed : null
  },
  serialize: (value: number) => String(value),
})

/** Short URL keys: links get pasted into Zalo, keep them readable. */
export const filterParsers = {
  q: parseAsString.withDefault(""),
  colors: parseAsArrayOf(parseAsString).withDefault([]),
  cm: parseAsStringLiteral(COLOR_MODES).withDefault("any"),
  kt: parseAsArrayOf(sizeTargetParser).withDefault([]),
  tol: parseAsNumberLiteral(TOLERANCES).withDefault(0),
  rot: parseAsBoolean.withDefault(true),
  wmin: cmParser,
  wmax: cmParser,
  hmin: cmParser,
  hmax: cmParser,
  o: parseAsStringLiteral(ORIENTATIONS),
  d: parseAsStringLiteral(DATE_PRESETS),
  from: isoDayParser,
  to: isoDayParser,
  type: parseAsArrayOf(parseAsString).withDefault([]),
  tags: parseAsArrayOf(parseAsString).withDefault([]),
  nosize: parseAsBoolean.withDefault(false),
  nocolor: parseAsBoolean.withDefault(false),
}

export type GalleryFilters = {
  q: string
  colors: string[]
  cm: ColorMode
  kt: SizeTarget[]
  tol: Tolerance
  rot: boolean
  wmin: number | null
  wmax: number | null
  hmin: number | null
  hmax: number | null
  o: Orientation | null
  d: DatePreset | null
  from: string | null
  to: string | null
  type: string[]
  tags: string[]
  nosize: boolean
  nocolor: boolean
}

export const EMPTY_FILTERS: GalleryFilters = {
  q: "",
  colors: [],
  cm: "any",
  kt: [],
  tol: 0,
  rot: true,
  wmin: null,
  wmax: null,
  hmin: null,
  hmax: null,
  o: null,
  d: null,
  from: null,
  to: null,
  type: [],
  tags: [],
  nosize: false,
  nocolor: false,
}

/** Filter groups, used for the "Bộ lọc (N)" badge and per-chip removal. */
export const FILTER_GROUPS = ["q", "colors", "size", "range", "o", "date", "type", "tags", "nosize", "nocolor"] as const
export type FilterGroup = (typeof FILTER_GROUPS)[number]

/** URL keys reset when a group is removed. Modifiers (cm, tol, rot) only matter with their group. */
export const GROUP_KEYS: Record<FilterGroup, (keyof GalleryFilters)[]> = {
  q: ["q"],
  colors: ["colors", "cm"],
  size: ["kt", "tol"],
  range: ["wmin", "wmax", "hmin", "hmax"],
  o: ["o"],
  date: ["d", "from", "to"],
  type: ["type"],
  tags: ["tags"],
  nosize: ["nosize"],
  nocolor: ["nocolor"],
}

export function activeGroups(filters: GalleryFilters): FilterGroup[] {
  const active: Record<FilterGroup, boolean> = {
    q: filters.q.trim() !== "",
    colors: filters.colors.length > 0,
    size: filters.kt.length > 0,
    range: [filters.wmin, filters.wmax, filters.hmin, filters.hmax].some((v) => v !== null),
    o: filters.o !== null,
    date: filters.d !== null || filters.from !== null || filters.to !== null,
    type: filters.type.length > 0,
    tags: filters.tags.length > 0,
    nosize: filters.nosize,
    nocolor: filters.nocolor,
  }
  return FILTER_GROUPS.filter((group) => active[group])
}

/** Patch that clears one group (null resets a nuqs key to its default and drops it from the URL). */
export function clearGroupPatch(group: FilterGroup): Partial<Record<keyof GalleryFilters, null>> {
  return Object.fromEntries(GROUP_KEYS[group].map((key) => [key, null]))
}

export function clearAllPatch(): Partial<Record<keyof GalleryFilters, null>> {
  return Object.fromEntries(FILTER_GROUPS.flatMap((group) => GROUP_KEYS[group]).map((key) => [key, null]))
}

/**
 * Server-side reader for the same URL state (image detail page: ←/→ within the filtered
 * results). `nuqs/server` parsers are shared, so client and server parse identically.
 */
export const loadGalleryState = createLoader({ ...filterParsers, sort: sortParser })
