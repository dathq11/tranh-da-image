import { describe, expect, it } from "vitest"

import { describeGroup } from "@/lib/filters/describe"
import { EMPTY_FILTERS, type GalleryFilters } from "@/lib/filters/schema"

const lookups = { colorNames: { xam: "Xám", trang: "Trắng", den: "Đen" }, stoneTypeNames: { marble: "Marble" } }
const label = (group: Parameters<typeof describeGroup>[0], patch: Partial<GalleryFilters>) =>
  describeGroup(group, { ...EMPTY_FILTERS, ...patch }, lookups)

describe("describeGroup", () => {
  it("colors use names and collapse long lists", () => {
    expect(label("colors", { colors: ["xam", "trang"] })).toBe("Màu: Xám, Trắng")
    expect(label("colors", { colors: ["xam", "trang", "den"], cm: "all" })).toBe("Màu (tất cả): Xám, Trắng +1")
  })

  it("size presets with tolerance", () => {
    expect(label("size", { kt: [{ w: 120, h: 240 }], tol: 5 })).toBe("KT: 120×240 ±5")
    expect(label("size", { kt: [{ w: 60.5, h: 120 }] })).toBe("KT: 60,5×120")
  })

  it("ranges", () => {
    expect(label("range", { wmin: 100, wmax: 130, hmin: 200 })).toBe("Rộng 100–130, Cao ≥ 200 cm")
  })

  it("dates", () => {
    expect(label("date", { d: "30d" })).toBe("30 ngày")
    expect(label("date", { from: "2026-01-02", to: "2026-02-03" })).toBe("02/01/2026 – 03/02/2026")
    expect(label("date", { from: "2026-01-02" })).toBe("Từ 02/01/2026")
    expect(label("date", { to: "2026-01-02" })).toBe("Đến 02/01/2026")
  })

  it("others", () => {
    expect(label("q", { q: " td-12 " })).toBe("“td-12”")
    expect(label("o", { o: "doc" })).toBe("Dọc")
    expect(label("type", { type: ["marble", "x"] })).toBe("Loại: Marble, x")
    expect(label("nocolor", {})).toBe("Chưa gắn màu")
  })
})
