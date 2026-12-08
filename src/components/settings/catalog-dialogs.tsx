"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { Controller, useForm, type FieldValues, type Path, type Resolver } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  colorFormSchema,
  hexSchema,
  stoneTypeFormSchema,
  type CatalogResult,
  type ColorFormFields,
  type ColorFormValues,
  type StoneTypeFormValues,
} from "@/lib/settings/schema"

type DialogShellProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  pending: boolean
  submitLabel: string
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
  children: React.ReactNode
}

export function DialogShell({ open, onOpenChange, title, description, pending, submitLabel, onSubmit, children }: DialogShellProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => onOpenChange(false)}>
              Huỷ
            </Button>
            <Button type="submit" size="lg" disabled={pending}>
              {pending && <Spinner aria-hidden />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Runs a Server Action and maps a field error back onto the form. */
function useSave<T extends FieldValues>(
  form: { setError: (name: Path<T>, error: { message: string }, options?: { shouldFocus: boolean }) => void },
  onSaved: () => void
) {
  const [pending, startTransition] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  const save = (action: () => Promise<CatalogResult>) => {
    setError(null)
    startTransition(async () => {
      const result = await action().catch(() => null)
      if (result?.ok) return onSaved()
      const message = result?.error ?? "Mất kết nối. Vui lòng thử lại."
      if (result && !result.ok && result.field) form.setError(result.field as Path<T>, { message }, { shouldFocus: true })
      else setError(message)
    })
  }
  return { pending, error, save, reset: () => setError(null) }
}

type StoneTypeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = add a new one. */
  initialName: string | null
  submit: (values: StoneTypeFormValues) => Promise<CatalogResult>
  onSaved: () => void
}

export function StoneTypeDialog({ open, onOpenChange, initialName, submit, onSaved }: StoneTypeDialogProps) {
  const form = useForm<StoneTypeFormValues>({
    resolver: zodResolver(stoneTypeFormSchema),
    defaultValues: { name: initialName ?? "" },
  })
  // Fresh form each time the dialog opens (add after add, or another row's edit).
  React.useEffect(() => {
    if (open) form.reset({ name: initialName ?? "" })
  }, [open, initialName, form])
  const { pending, error, save } = useSave<StoneTypeFormValues>(form, onSaved)
  const nameError = form.formState.errors.name

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={initialName === null ? "Thêm loại đá" : "Sửa loại đá"}
      description={initialName === null ? undefined : "Ảnh đang gắn loại này sẽ hiện tên mới."}
      pending={pending}
      submitLabel={initialName === null ? "Thêm" : "Lưu"}
      onSubmit={form.handleSubmit((values) => save(() => submit(values)))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(nameError)}>
          <FieldLabel htmlFor="stone-type-name">Tên loại đá</FieldLabel>
          <Input
            id="stone-type-name"
            autoFocus
            placeholder="vd Đá xuyên sáng"
            aria-invalid={Boolean(nameError)}
            {...form.register("name")}
          />
          <FieldError errors={[nameError, error ? { message: error } : undefined]} />
        </Field>
      </FieldGroup>
    </DialogShell>
  )
}

type ColorDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = add a new one. */
  initial: ColorFormFields | null
  submit: (values: ColorFormValues) => Promise<CatalogResult>
  onSaved: () => void
}

const DEFAULT_HEX = "#9C9C98"

export function ColorDialog({ open, onOpenChange, initial, submit, onSaved }: ColorDialogProps) {
  const form = useForm<ColorFormFields, unknown, ColorFormValues>({
    resolver: zodResolver(colorFormSchema) as Resolver<ColorFormFields, unknown, ColorFormValues>,
    defaultValues: initial ?? { name: "", hex: DEFAULT_HEX },
  })
  const initialName = initial?.name
  const initialHex = initial?.hex
  React.useEffect(() => {
    if (open) form.reset({ name: initialName ?? "", hex: initialHex ?? DEFAULT_HEX })
  }, [open, initialName, initialHex, form])
  const { pending, error, save } = useSave<ColorFormFields>(form, onSaved)
  const { errors } = form.formState

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={initial === null ? "Thêm màu" : "Sửa màu"}
      pending={pending}
      submitLabel={initial === null ? "Thêm" : "Lưu"}
      onSubmit={form.handleSubmit((values) => save(() => submit(values)))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="color-name">Tên màu</FieldLabel>
          <Input id="color-name" autoFocus placeholder="vd Xanh ngọc" aria-invalid={Boolean(errors.name)} {...form.register("name")} />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={Boolean(errors.hex)}>
          <FieldLabel htmlFor="color-hex">Màu đại diện</FieldLabel>
          <Controller
            control={form.control}
            name="hex"
            render={({ field }) => {
              const parsed = hexSchema.safeParse(field.value)
              return (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Chọn màu"
                    value={parsed.success ? parsed.data.toLowerCase() : DEFAULT_HEX.toLowerCase()}
                    onChange={(event) => field.onChange(event.target.value.toUpperCase())}
                    className="size-9 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5"
                  />
                  <Input
                    id="color-hex"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    spellCheck={false}
                    className="w-32 font-mono uppercase tabular"
                    aria-invalid={Boolean(errors.hex)}
                  />
                </div>
              )
            }}
          />
          <FieldDescription>Dùng để hiện ô màu và để máy tự gợi ý màu cho ảnh tải lên sau này.</FieldDescription>
          <FieldError errors={[errors.hex, error ? { message: error } : undefined]} />
        </Field>
      </FieldGroup>
    </DialogShell>
  )
}
