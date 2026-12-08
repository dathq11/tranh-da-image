"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { Controller, useForm } from "react-hook-form"

import { ColorGrid } from "@/components/gallery/color-grid"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { editFormSchema, type EditFormFields, type EditFormValues } from "@/lib/images/edit-schema"
import type { ColorOption } from "@/types/gallery"

const NO_TYPE = "__none__"

export type FieldErrorFromServer = { field: keyof EditFormFields; message: string } | null

type DetailEditFormProps = {
  defaultValues: EditFormFields
  colors: ColorOption[]
  stoneTypes: { slug: string; name: string }[]
  today: string
  serverError: FieldErrorFromServer
  onSubmit: (values: EditFormValues) => void
  onCancel: () => void
  /**
   * "sheet" (mobile bottom sheet): no autofocus, so the keyboard doesn't cover the form as it
   * opens, and Huỷ / Lưu stick to the bottom so they're reachable without scrolling.
   */
  variant?: "panel" | "sheet"
}

/** Edit mode of the detail panel (design.md §7 [Sửa]); validated with the same zod schema as the server. */
export function DetailEditForm({
  defaultValues,
  colors,
  stoneTypes,
  today,
  serverError,
  onSubmit,
  onCancel,
  variant = "panel",
}: DetailEditFormProps) {
  const inSheet = variant === "sheet"
  const form = useForm<EditFormFields, unknown, EditFormValues>({
    resolver: zodResolver(editFormSchema),
    defaultValues,
  })
  const { errors } = form.formState

  React.useEffect(() => {
    if (serverError) form.setError(serverError.field, { message: serverError.message }, { shouldFocus: true })
  }, [serverError, form])

  const typeItems = [{ value: NO_TYPE, label: "Chưa chọn" }, ...stoneTypes.map((t) => ({ value: t.slug, label: t.name }))]

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel()
      }}
    >
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(errors.code)}>
          <FieldLabel htmlFor="edit-code">Mã</FieldLabel>
          <Input id="edit-code" autoFocus={!inSheet} className="font-mono uppercase" aria-invalid={Boolean(errors.code)} {...form.register("code")} />
          <FieldError errors={[errors.code]} />
        </Field>
        <Field data-invalid={Boolean(errors.title)}>
          <FieldLabel htmlFor="edit-title">Tên mẫu</FieldLabel>
          <Input id="edit-title" placeholder="vd Trắng vân mây" aria-invalid={Boolean(errors.title)} {...form.register("title")} />
          <FieldError errors={[errors.title]} />
        </Field>
        <Field data-invalid={Boolean(errors.colors)}>
          <FieldLabel>Màu</FieldLabel>
          <Controller
            control={form.control}
            name="colors"
            render={({ field }) => <ColorGrid colors={colors} value={field.value} onChange={field.onChange} />}
          />
          <FieldError errors={[errors.colors]} />
        </Field>
        <Field data-invalid={Boolean(errors.sizeW || errors.sizeH)}>
          <FieldLabel htmlFor="edit-w">Kích thước (Rộng × Cao, cm)</FieldLabel>
          <div className="flex items-center gap-2">
            <Input id="edit-w" inputMode="decimal" placeholder="Rộng" aria-label="Rộng (cm)" aria-invalid={Boolean(errors.sizeW)} className="tabular" {...form.register("sizeW")} />
            <span aria-hidden className="text-muted-foreground">×</span>
            <Input inputMode="decimal" placeholder="Cao" aria-label="Cao (cm)" aria-invalid={Boolean(errors.sizeH)} className="tabular" {...form.register("sizeH")} />
          </div>
          <FieldError errors={[errors.sizeW, errors.sizeH]} />
        </Field>
        <Field data-invalid={Boolean(errors.stoneType)}>
          <FieldLabel>Loại đá</FieldLabel>
          <Controller
            control={form.control}
            name="stoneType"
            render={({ field }) => (
              <Select
                items={typeItems}
                value={field.value ?? NO_TYPE}
                onValueChange={(value) => field.onChange(value === NO_TYPE || value == null ? null : String(value))}
              >
                <SelectTrigger aria-label="Loại đá" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {typeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.stoneType]} />
        </Field>
        <Field data-invalid={Boolean(errors.postedAt)}>
          <FieldLabel htmlFor="edit-posted">Ngày đăng</FieldLabel>
          <Input id="edit-posted" type="date" max={today} className="tabular" aria-invalid={Boolean(errors.postedAt)} {...form.register("postedAt")} />
          <FieldError errors={[errors.postedAt]} />
        </Field>
        <Field data-invalid={Boolean(errors.note)}>
          <FieldLabel htmlFor="edit-note">Mô tả</FieldLabel>
          <Textarea id="edit-note" rows={3} placeholder="vd Vân mây xám, mặt bóng, hợp phòng khách" {...form.register("note")} />
          <FieldError errors={[errors.note]} />
        </Field>
        <div
          className={
            inSheet
              ? "sticky bottom-0 -mx-4 grid grid-cols-2 gap-2 border-t bg-popover px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
              : "flex justify-end gap-2"
          }
        >
          <Button type="button" variant="outline" size={inSheet ? "lg" : "default"} onClick={onCancel}>
            Huỷ
          </Button>
          <Button type="submit" size={inSheet ? "lg" : "default"}>
            Lưu thay đổi
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
