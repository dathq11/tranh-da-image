import { describe, expect, it } from "vitest"

import { SORT_VALUES } from "@/lib/filters/schema"
import {
  cursorFilter,
  cursorFilterBefore,
  cursorFromRow,
  orderFor,
  quoteFilterValue,
  reverseOrder,
} from "@/lib/gallery/pagination"

const ID = "7f9c1e1a-0000-4000-8000-000000000001"
const row = { id: ID, posted_at: "2026-12-07", code: "TD-000123", size_area: 28800 }

describe("orderFor", () => {
  it.each(SORT_VALUES)("%s ends with id as a unique tie-breaker", (sort) => {
    const order = orderFor(sort)
    expect(order.at(-1)?.column).toBe("id")
  })

  it("puts unknown sizes last", () => {
    expect(orderFor("size")[0]).toEqual({ column: "size_area", ascending: true, nullsFirst: false })
  })

  it("orders newest by date, then code (latest upload of the day first), then id, all descending", () => {
    expect(orderFor("newest").map((o) => o.column)).toEqual(["posted_at", "code", "id"])
    expect(orderFor("newest").map((o) => o.ascending)).toEqual([false, false, false])
  })
})

describe("quoteFilterValue", () => {
  it("wraps values in double quotes", () => {
    expect(quoteFilterValue("TD-1")).toBe('"TD-1"')
    expect(quoteFilterValue(120.5)).toBe('"120.5"')
  })

  it("escapes characters that would break a PostgREST logic tree", () => {
    expect(quoteFilterValue('a"b')).toBe('"a\\"b"')
    expect(quoteFilterValue("a\\b")).toBe('"a\\\\b"')
    expect(quoteFilterValue("x),id.gt.(0")).toBe('"x),id.gt.(0"')
  })
})

describe("cursorFilter", () => {
  it("newest: earlier date, or same date with smaller code, or same code with smaller id", () => {
    expect(cursorFilter(cursorFromRow("newest", row))).toBe(
      `posted_at.lt."2026-12-07",and(posted_at.eq."2026-12-07",code.lt."TD-000123"),and(posted_at.eq."2026-12-07",code.eq."TD-000123",id.lt."${ID}")`
    )
  })

  it("oldest: later date, or same date with larger code, or same code with larger id", () => {
    expect(cursorFilter(cursorFromRow("oldest", row))).toBe(
      `posted_at.gt."2026-12-07",and(posted_at.eq."2026-12-07",code.gt."TD-000123"),and(posted_at.eq."2026-12-07",code.eq."TD-000123",id.gt."${ID}")`
    )
  })

  it("code: next code, or same code with larger id", () => {
    expect(cursorFilter(cursorFromRow("code", row))).toBe(
      `code.gt."TD-000123",and(code.eq."TD-000123",id.gt."${ID}")`
    )
  })

  it("size: larger area, same area with larger id, or the unknown-size tail", () => {
    expect(cursorFilter(cursorFromRow("size", row))).toBe(
      `size_area.gt."28800",and(size_area.eq."28800",id.gt."${ID}"),size_area.is.null`
    )
  })

  it("size: inside the null tail only compares ids", () => {
    expect(cursorFilter(cursorFromRow("size", { ...row, size_area: null }))).toBe(
      `and(size_area.is.null,id.gt."${ID}")`
    )
  })

  it("keeps a hostile code inside its quotes", () => {
    const filter = cursorFilter(cursorFromRow("code", { ...row, code: 'X",id.gt."' }))
    expect(filter.startsWith('code.gt."X\\",id.gt.\\""')).toBe(true)
  })
})

describe("cursorFilterBefore / reverseOrder", () => {
  it("mirrors cursorFilter for each sort", () => {
    expect(cursorFilterBefore({ sort: "newest", postedAt: "2026-12-07", code: "TD-2", id: "b" })).toBe(
      'posted_at.gt."2026-12-07",and(posted_at.eq."2026-12-07",code.gt."TD-2"),and(posted_at.eq."2026-12-07",code.eq."TD-2",id.gt."b")'
    )
    expect(cursorFilterBefore({ sort: "code", code: "TD-2", id: "b" })).toBe('code.lt."TD-2",and(code.eq."TD-2",id.lt."b")')
    expect(cursorFilterBefore({ sort: "size", area: null, id: "b" })).toBe(
      'size_area.not.is.null,and(size_area.is.null,id.lt."b")'
    )
    expect(cursorFilterBefore({ sort: "size", area: 100, id: "b" })).toBe(
      'size_area.lt."100",and(size_area.eq."100",id.lt."b")'
    )
  })

  it("flips direction and nulls placement", () => {
    expect(reverseOrder(orderFor("size"))).toEqual([
      { column: "size_area", ascending: false, nullsFirst: true },
      { column: "id", ascending: false },
    ])
  })
})
