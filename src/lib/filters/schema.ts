import { parseAsStringLiteral } from "nuqs"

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
