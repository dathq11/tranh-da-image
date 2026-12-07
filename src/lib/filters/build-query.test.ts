import { describe, expect, it } from "vitest"

import {
  addDays,
  applyFilterOps,
  buildFilterOps,
  normalizeSearch,
  pgArray,
  pgInList,
  presetRange,
  resolveDateRange,
  sizeRangeOps,
  sizeTargetsExpr,
  todayInVietnam,
  type FilterOp,
} from "@/lib/filters/build-query"
import { EMPTY_FILTERS, type GalleryFilters } from "@/lib/filters/schema"

const TODAY = "2026-12-07"
const build = (patch: Partial<GalleryFilters>) => buildFilterOps({ ...EMPTY_FILTERS, ...patch }, { today: TODAY })
const filter = (column: string, operator: string, value: string): FilterOp => ({ kind: "filter", column, operator, value })

describe("buildFilterOps", () => {
  it("adds nothing without filters", () => {
    expect(build({})).toEqual([])
  })

  describe("search", () => {
    it("is case- and accent-insensitive, one ilike per word", () => {
      expect(build({ q: "  Đá Vân  mây " })).toEqual([
        filter("search_text", "ilike", "*da*"),
        filter("search_text", "ilike", "*van*"),
        filter("search_text", "ilike", "*may*"),
      ])
    })

    it("matches code prefixes as substrings", () => {
      expect(build({ q: "TD-12" })).toEqual([filter("search_text", "ilike", "*td-12*")])
    })

    it("strips wildcard characters", () => {
      expect(normalizeSearch("a%b_c*d\\e")).toEqual(["a", "b", "c", "d", "e"])
    })

    it("dedupes and caps tokens", () => {
      expect(normalizeSearch("x x y z w v u t")).toEqual(["x", "y", "z", "w", "v"])
      expect(normalizeSearch("a".repeat(80))[0]).toHaveLength(50)
    })

    it("ignores blank queries", () => {
      expect(build({ q: "   " })).toEqual([])
    })
  })

  describe("colors", () => {
    it("any → overlaps (&&)", () => {
      expect(build({ colors: ["xam", "trang"] })).toEqual([filter("colors", "ov", '{"xam","trang"}')])
    })

    it("all → contains (@>)", () => {
      expect(build({ colors: ["xam", "trang"], cm: "all" })).toEqual([filter("colors", "cs", '{"xam","trang"}')])
    })

    it("mode alone does nothing", () => {
      expect(build({ cm: "all" })).toEqual([])
    })

    it("'Chưa gắn màu' matches the empty array", () => {
      expect(build({ nocolor: true })).toEqual([filter("colors", "eq", "{}")])
    })
  })

  describe("size presets", () => {
    it("exact without rotation", () => {
      expect(sizeTargetsExpr([{ w: 120, h: 240 }], 0, false)).toBe(
        "and(size_w_cm.gte.120,size_w_cm.lte.120,size_h_cm.gte.240,size_h_cm.lte.240)"
      )
    })

    it("tolerance widens both sides, rotation adds the swapped rectangle", () => {
      expect(build({ kt: [{ w: 60, h: 120 }], tol: 5 })).toEqual([
        {
          kind: "or",
          expr:
            "and(size_w_cm.gte.55,size_w_cm.lte.65,size_h_cm.gte.115,size_h_cm.lte.125)," +
            "and(size_w_cm.gte.115,size_w_cm.lte.125,size_h_cm.gte.55,size_h_cm.lte.65)",
        },
      ])
    })

    it("square sizes are not duplicated by rotation", () => {
      expect(sizeTargetsExpr([{ w: 80, h: 80 }], 2, true)).toBe(
        "and(size_w_cm.gte.78,size_w_cm.lte.82,size_h_cm.gte.78,size_h_cm.lte.82)"
      )
    })

    it("several presets are alternatives in one or", () => {
      const expr = sizeTargetsExpr([{ w: 60, h: 120 }, { w: 120, h: 60 }], 0, true)
      expect(expr?.split("),and(")).toHaveLength(2)
    })

    it("lower bounds never go negative and decimals stay clean", () => {
      expect(sizeTargetsExpr([{ w: 5, h: 60.5 }], 10, false)).toBe(
        "and(size_w_cm.gte.0,size_w_cm.lte.15,size_h_cm.gte.50.5,size_h_cm.lte.70.5)"
      )
    })

    it("tolerance alone does nothing", () => {
      expect(build({ tol: 10 })).toEqual([])
    })
  })

  describe("size ranges", () => {
    const none = { wmin: null, wmax: null, hmin: null, hmax: null }

    it("plain filters without rotation", () => {
      expect(sizeRangeOps({ ...none, wmin: 100, hmax: 250 }, false)).toEqual([
        filter("size_w_cm", "gte", "100"),
        filter("size_h_cm", "lte", "250"),
      ])
    })

    it("rotation also accepts swapped sides", () => {
      expect(sizeRangeOps({ ...none, wmin: 100, wmax: 130 }, true)).toEqual([
        {
          kind: "or",
          expr: "and(size_w_cm.gte.100,size_w_cm.lte.130),and(size_h_cm.gte.100,size_h_cm.lte.130)",
        },
      ])
    })

    it("single bound with rotation", () => {
      expect(sizeRangeOps({ ...none, hmin: 200 }, true)).toEqual([
        { kind: "or", expr: "size_h_cm.gte.200,size_w_cm.gte.200" },
      ])
    })

    it("identical bounds on both sides need no rotation branch", () => {
      expect(sizeRangeOps({ wmin: 50, wmax: 60, hmin: 50, hmax: 60 }, true)).toHaveLength(4)
    })

    it("no bounds → nothing", () => {
      expect(sizeRangeOps(none, true)).toEqual([])
    })
  })

  it("'Chưa có kích thước' matches a missing side", () => {
    expect(build({ nosize: true })).toEqual([{ kind: "or", expr: "size_w_cm.is.null,size_h_cm.is.null" }])
  })

  it("orientation", () => {
    expect(build({ o: "doc" })).toEqual([filter("orientation", "eq", "doc")])
  })

  describe("dates", () => {
    it("preset → inclusive range ending today", () => {
      expect(build({ d: "7d" })).toEqual([
        filter("posted_at", "gte", "2026-12-01"),
        filter("posted_at", "lte", TODAY),
      ])
    })

    it("custom open-ended range", () => {
      expect(build({ from: "2026-01-15" })).toEqual([filter("posted_at", "gte", "2026-01-15")])
      expect(build({ to: "2026-01-15" })).toEqual([filter("posted_at", "lte", "2026-01-15")])
    })

    it("preset wins over a custom range", () => {
      expect(resolveDateRange({ d: "today", from: "2020-01-01", to: "2020-02-01" }, TODAY)).toEqual({
        from: TODAY,
        to: TODAY,
      })
    })

    it("reversed range is swapped", () => {
      expect(resolveDateRange({ d: null, from: "2026-03-01", to: "2026-01-01" }, TODAY)).toEqual({
        from: "2026-01-01",
        to: "2026-03-01",
      })
    })

    it("presets", () => {
      expect(presetRange("today", TODAY)).toEqual({ from: TODAY, to: TODAY })
      expect(presetRange("30d", TODAY).from).toBe("2026-11-08")
      expect(presetRange("year", TODAY).from).toBe("2026-01-01")
    })

    it("addDays crosses months and years", () => {
      expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
      expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    })

    it("today is computed in Asia/Ho_Chi_Minh (UTC+7)", () => {
      expect(todayInVietnam(new Date("2026-12-06T17:30:00Z"))).toBe("2026-12-07")
      expect(todayInVietnam(new Date("2026-12-06T16:59:00Z"))).toBe("2026-12-06")
    })
  })

  it("stone types → quoted in list", () => {
    expect(build({ type: ["marble", "onyx"] })).toEqual([filter("stone_type", "in", '("marble","onyx")')])
  })

  it("tags → overlaps, quoting spaces and quotes", () => {
    expect(build({ tags: ['vân mây', 'a"b'] })).toEqual([filter("tags", "ov", '{"vân mây","a\\"b"}')])
  })

  it("combines groups with AND", () => {
    const ops = build({ q: "xam", colors: ["xam"], kt: [{ w: 60, h: 120 }], o: "doc", d: "today" })
    expect(ops.map((op) => (op.kind === "or" ? "or" : op.column))).toEqual([
      "search_text",
      "colors",
      "or",
      "orientation",
      "posted_at",
      "posted_at",
    ])
  })
})

describe("encoding helpers", () => {
  it("pgArray escapes backslashes and quotes", () => {
    expect(pgArray(["a\\b", 'c"d'])).toBe('{"a\\\\b","c\\"d"}')
  })

  it("pgInList quotes values", () => {
    expect(pgInList(["a,b"])).toBe('("a,b")')
  })
})

describe("applyFilterOps", () => {
  it("maps ops onto the builder in order", () => {
    const calls: string[] = []
    const builder = {
      filter(column: string, operator: string, value: unknown) {
        calls.push(`filter ${column} ${operator} ${String(value)}`)
        return builder
      },
      or(expr: string) {
        calls.push(`or ${expr}`)
        return builder
      },
    }
    applyFilterOps(builder, [filter("orientation", "eq", "doc"), { kind: "or", expr: "a.is.null" }])
    expect(calls).toEqual(["filter orientation eq doc", "or a.is.null"])
  })
})
