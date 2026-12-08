import type { SortValue } from "@/lib/filters/schema"

/** rule.md §5: 48 images per page. */
export const PAGE_SIZE = 48

export type OrderSpec = {
  column: "posted_at" | "code" | "size_area" | "id"
  ascending: boolean
  nullsFirst?: boolean
}

/** ORDER BY for each sort. Every order ends with `id` so the key is unique (stable keyset). */
export function orderFor(sort: SortValue): OrderSpec[] {
  switch (sort) {
    case "newest":
      return [
        { column: "posted_at", ascending: false },
        // Same-day uploads: the code is sequential, so the latest upload comes first (a uuid would be random).
        { column: "code", ascending: false },
        { column: "id", ascending: false },
      ]
    case "oldest":
      return [
        { column: "posted_at", ascending: true },
        { column: "code", ascending: true },
        { column: "id", ascending: true },
      ]
    case "code":
      return [
        { column: "code", ascending: true },
        { column: "id", ascending: true },
      ]
    case "size":
      return [
        { column: "size_area", ascending: true, nullsFirst: false },
        { column: "id", ascending: true },
      ]
  }
}

/** Position after the last row of a page. Shape depends on the sort. */
export type Cursor =
  | { sort: "newest" | "oldest"; postedAt: string; code: string; id: string }
  | { sort: "code"; code: string; id: string }
  | { sort: "size"; area: number | null; id: string }

export type CursorSource = {
  id: string
  posted_at: string
  code: string
  size_area: number | null
}

export function cursorFromRow(sort: SortValue, row: CursorSource): Cursor {
  switch (sort) {
    case "newest":
    case "oldest":
      return { sort, postedAt: row.posted_at, code: row.code, id: row.id }
    case "code":
      return { sort, code: row.code, id: row.id }
    case "size":
      return { sort, area: row.size_area, id: row.id }
  }
}

/**
 * Quotes a value for a PostgREST logic-tree filter (`or=(...)`), so codes that
 * contain `,` `.` `(` `)` or quotes cannot break or inject into the filter.
 */
export function quoteFilterValue(value: string | number): string {
  return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`
}

/**
 * PostgREST `or` filter selecting rows strictly after the cursor in the cursor's sort order.
 * Example (newest): `posted_at.lt."2026-12-07",and(posted_at.eq."2026-12-07",id.lt."…")`.
 */
export function cursorFilter(cursor: Cursor): string {
  const id = quoteFilterValue(cursor.id)
  switch (cursor.sort) {
    case "newest": {
      const d = quoteFilterValue(cursor.postedAt)
      const c = quoteFilterValue(cursor.code)
      return `posted_at.lt.${d},and(posted_at.eq.${d},code.lt.${c}),and(posted_at.eq.${d},code.eq.${c},id.lt.${id})`
    }
    case "oldest": {
      const d = quoteFilterValue(cursor.postedAt)
      const c = quoteFilterValue(cursor.code)
      return `posted_at.gt.${d},and(posted_at.eq.${d},code.gt.${c}),and(posted_at.eq.${d},code.eq.${c},id.gt.${id})`
    }
    case "code": {
      const c = quoteFilterValue(cursor.code)
      return `code.gt.${c},and(code.eq.${c},id.gt.${id})`
    }
    case "size": {
      // NULLS LAST: once in the null tail only ids remain to compare.
      if (cursor.area === null) return `and(size_area.is.null,id.gt.${id})`
      const a = quoteFilterValue(cursor.area)
      return `size_area.gt.${a},and(size_area.eq.${a},id.gt.${id}),size_area.is.null`
    }
  }
}

/**
 * PostgREST `or` filter selecting rows strictly *before* the cursor in the sort order
 * (the previous image on the detail page). Mirror of `cursorFilter`.
 */
export function cursorFilterBefore(cursor: Cursor): string {
  const id = quoteFilterValue(cursor.id)
  switch (cursor.sort) {
    case "newest": {
      const d = quoteFilterValue(cursor.postedAt)
      const c = quoteFilterValue(cursor.code)
      return `posted_at.gt.${d},and(posted_at.eq.${d},code.gt.${c}),and(posted_at.eq.${d},code.eq.${c},id.gt.${id})`
    }
    case "oldest": {
      const d = quoteFilterValue(cursor.postedAt)
      const c = quoteFilterValue(cursor.code)
      return `posted_at.lt.${d},and(posted_at.eq.${d},code.lt.${c}),and(posted_at.eq.${d},code.eq.${c},id.lt.${id})`
    }
    case "code": {
      const c = quoteFilterValue(cursor.code)
      return `code.lt.${c},and(code.eq.${c},id.lt.${id})`
    }
    case "size": {
      // NULLS LAST: every sized row comes before the null tail.
      if (cursor.area === null) return `size_area.not.is.null,and(size_area.is.null,id.lt.${id})`
      const a = quoteFilterValue(cursor.area)
      return `size_area.lt.${a},and(size_area.eq.${a},id.lt.${id})`
    }
  }
}

/** The same ORDER BY walked backwards (NULLS LAST becomes NULLS FIRST). */
export function reverseOrder(order: OrderSpec[]): OrderSpec[] {
  return order.map((spec) => ({
    ...spec,
    ascending: !spec.ascending,
    ...(spec.nullsFirst === undefined ? {} : { nullsFirst: !spec.nullsFirst }),
  }))
}
