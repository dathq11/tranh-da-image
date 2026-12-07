import { describe, expect, it } from "vitest"

import { editFormSchema, imageEditSchema, toEditInput, toFormFields } from "@/lib/images/edit-schema"

const image = {
  id: "00000000-0000-4000-8000-000000000001",
  code: "TD-000123",
  title: null,
  colors: ["xam"],
  size_w_cm: 120,
  size_h_cm: 240,
  stone_type: "marble",
  tags: ["bóng"],
  note: null,
  posted_at: "2026-12-07",
}

describe("editFormSchema", () => {
  it("round-trips an image through the form", () => {
    const values = editFormSchema.parse(toFormFields(image))
    expect(values).toMatchObject({ code: "TD-000123", sizeW: 120, sizeH: 240, tags: ["bóng"], title: "" })
    const input = imageEditSchema.parse(toEditInput(image.id, values))
    expect(input).toMatchObject({ title: null, note: null, sizeW: 120 })
  })

  it("parses decimal commas, normalises the code and tags", () => {
    const values = editFormSchema.parse({
      ...toFormFields(image),
      code: " td-12 ",
      sizeW: "60,5",
      sizeH: "120",
      tags: "vân mây,  bóng, vân mây",
    })
    expect(values).toMatchObject({ code: "TD-12", sizeW: 60.5, tags: ["vân mây", "bóng"] })
  })

  it("rejects half sizes and out-of-range sides with Vietnamese messages", () => {
    const half = editFormSchema.safeParse({ ...toFormFields(image), sizeH: "" })
    expect(half.success).toBe(false)
    expect(half.error?.issues[0]?.message).toBe("Nhập đủ cả Rộng và Cao")
    const big = editFormSchema.safeParse({ ...toFormFields(image), sizeW: "900" })
    expect(big.error?.issues[0]).toMatchObject({ path: ["sizeW"], message: "Kích thước từ 5 đến 500 cm" })
  })

  it("the server schema rejects a non-uuid id", () => {
    expect(imageEditSchema.safeParse({ ...toEditInput("x", editFormSchema.parse(toFormFields(image))) }).success).toBe(false)
  })
})
