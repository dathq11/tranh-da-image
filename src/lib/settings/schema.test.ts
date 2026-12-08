import { describe, expect, it } from "vitest"

import { colorFormSchema, moveInOrder, slugify, sortValue, stoneTypeFormSchema } from "@/lib/settings/schema"

describe("slugify", () => {
  it.each([
    ["Đá xuyên sáng", "da-xuyen-sang"],
    ["Marble (cẩm thạch)", "marble-cam-thach"],
    ["  Xanh   dương ", "xanh-duong"],
    ["Kem/Be", "kem-be"],
    ["Đa sắc/Vân mây", "da-sac-van-may"],
    ["Ngọc 2024", "ngoc-2024"],
    ["!!!", ""],
  ])("%s → %s", (name, slug) => {
    expect(slugify(name)).toBe(slug)
  })

  it("caps length without a trailing dash", () => {
    const slug = slugify("a".repeat(39) + " bcd")
    expect(slug.length).toBeLessThanOrEqual(40)
    expect(slug.endsWith("-")).toBe(false)
  })
})

describe("form schemas", () => {
  it("trims names and rejects names without letters or digits", () => {
    expect(stoneTypeFormSchema.parse({ name: "  Onyx " }).name).toBe("Onyx")
    expect(stoneTypeFormSchema.safeParse({ name: "" }).success).toBe(false)
    expect(stoneTypeFormSchema.safeParse({ name: "---" }).success).toBe(false)
    expect(stoneTypeFormSchema.safeParse({ name: "x".repeat(41) }).success).toBe(false)
  })

  it("normalises hex colours", () => {
    expect(colorFormSchema.parse({ name: "Xám", hex: "9c9c98" }).hex).toBe("#9C9C98")
    expect(colorFormSchema.parse({ name: "Xám", hex: "#aabbcc" }).hex).toBe("#AABBCC")
    expect(colorFormSchema.safeParse({ name: "Xám", hex: "#abc" }).success).toBe(false)
    expect(colorFormSchema.safeParse({ name: "Xám", hex: "red" }).success).toBe(false)
  })
})

describe("moveInOrder", () => {
  it("moves an item one step", () => {
    expect(moveInOrder(["a", "b", "c"], 1, "up")).toEqual(["b", "a", "c"])
    expect(moveInOrder(["a", "b", "c"], 1, "down")).toEqual(["a", "c", "b"])
  })

  it("returns null at the ends", () => {
    expect(moveInOrder(["a", "b"], 0, "up")).toBeNull()
    expect(moveInOrder(["a", "b"], 1, "down")).toBeNull()
    expect(moveInOrder(["a"], 3, "up")).toBeNull()
  })

  it("spaces sort values by 10", () => {
    expect([0, 1, 2].map(sortValue)).toEqual([10, 20, 30])
  })
})
