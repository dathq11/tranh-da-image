"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { CopyIcon, SparklesIcon } from "lucide-react"
import * as React from "react"
import { Controller, useForm, type Path } from "react-hook-form"
import { z } from "zod"

import { DialogShell } from "@/components/settings/catalog-dialogs"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  PASSWORD_MIN,
  ROLE_LABELS,
  createUserSchema,
  updateUserSchema,
  type ManagedUser,
  type UserResult,
} from "@/lib/settings/users"
import type { Role } from "@/types/domain"

const ROLE_HINTS: Record<Role, string> = {
  staff: "Tải ảnh, sửa thông tin, lọc và tạo link chia sẻ.",
  admin: "Thêm quyền quản lý người dùng, bảng màu và loại đá.",
}

const ACTIVE =
  "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90"

/** 12 characters without look-alikes (0/O, 1/l/I), easy to read out over the phone. */
function randomPassword(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")
}

function useSave<T extends Record<string, unknown>>(
  setError: (name: Path<T>, error: { message: string }, options?: { shouldFocus: boolean }) => void,
  onSaved: () => void
) {
  const [pending, startTransition] = React.useTransition()
  const [error, setFormError] = React.useState<string | null>(null)
  const save = (action: () => Promise<UserResult>) => {
    setFormError(null)
    startTransition(async () => {
      const result = await action().catch(() => null)
      if (result?.ok) return onSaved()
      const message = result?.error ?? "Mất kết nối. Vui lòng thử lại."
      if (result && !result.ok && result.field) setError(result.field as Path<T>, { message }, { shouldFocus: true })
      else setFormError(message)
    })
  }
  return { pending, error, save }
}

function RoleField({ value, onChange, disabled }: { value: Role; onChange: (role: Role) => void; disabled?: boolean }) {
  return (
    <>
      <ToggleGroup
        aria-label="Quyền"
        variant="outline"
        spacing={0}
        value={[value]}
        disabled={disabled}
        onValueChange={(next) => {
          const role = next[0] as Role | undefined
          if (role) onChange(role)
        }}
        className="w-full"
      >
        {(["staff", "admin"] as const).map((role) => (
          <ToggleGroupItem key={role} value={role} className={`flex-1 ${ACTIVE}`}>
            {ROLE_LABELS[role]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <FieldDescription>{ROLE_HINTS[value]}</FieldDescription>
    </>
  )
}

function PasswordInput({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  invalid: boolean
}) {
  return (
    <InputGroup>
      <InputGroupInput
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="new-password"
        spellCheck={false}
        className="font-mono"
        aria-invalid={invalid}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="icon-xs" aria-label="Tạo mật khẩu ngẫu nhiên" onClick={() => onChange(randomPassword())}>
          <SparklesIcon aria-hidden />
        </InputGroupButton>
        <InputGroupButton
          size="icon-xs"
          aria-label="Copy mật khẩu"
          disabled={!value}
          onClick={() =>
            navigator.clipboard
              .writeText(value)
              .then(() => toast.add({ type: "success", title: "Đã copy mật khẩu" }))
              .catch(() => toast.add({ type: "error", title: "Không copy được" }))
          }
        >
          <CopyIcon aria-hidden />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

type CreateFields = z.input<typeof createUserSchema>

export function CreateUserDialog({
  open,
  onOpenChange,
  submit,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  submit: (values: CreateFields) => Promise<UserResult>
  onSaved: () => void
}) {
  const empty = React.useCallback(
    (): CreateFields => ({ fullName: "", email: "", password: randomPassword(), role: "staff" }),
    []
  )
  const form = useForm<CreateFields>({ resolver: zodResolver(createUserSchema), defaultValues: empty() })
  React.useEffect(() => {
    if (open) form.reset(empty())
  }, [open, form, empty])
  const { pending, error, save } = useSave<CreateFields>(form.setError, onSaved)
  const { errors } = form.formState

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Thêm người dùng"
      description="Người dùng đăng nhập ngay bằng email và mật khẩu này. Hãy gửi mật khẩu cho họ."
      pending={pending}
      submitLabel="Thêm"
      onSubmit={form.handleSubmit((values) => save(() => submit(values)))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(errors.fullName)}>
          <FieldLabel htmlFor="user-name">Họ tên</FieldLabel>
          <Input id="user-name" autoFocus placeholder="vd Nguyễn Văn A" aria-invalid={Boolean(errors.fullName)} {...form.register("fullName")} />
          <FieldError errors={[errors.fullName]} />
        </Field>
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="user-email">Email đăng nhập</FieldLabel>
          <Input
            id="user-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="ten@congty.vn"
            aria-invalid={Boolean(errors.email)}
            {...form.register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="user-password">Mật khẩu</FieldLabel>
          <Controller
            control={form.control}
            name="password"
            render={({ field }) => (
              <PasswordInput id="user-password" value={field.value} onChange={field.onChange} invalid={Boolean(errors.password)} />
            )}
          />
          <FieldDescription>Tối thiểu {PASSWORD_MIN} ký tự. Bấm ✦ để tạo mật khẩu mới.</FieldDescription>
          <FieldError errors={[errors.password]} />
        </Field>
        <Field>
          <FieldLabel>Quyền</FieldLabel>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => <RoleField value={field.value} onChange={field.onChange} />}
          />
          <FieldError errors={[error ? { message: error } : undefined]} />
        </Field>
      </FieldGroup>
    </DialogShell>
  )
}

const editFormSchema = updateUserSchema.omit({ id: true })
type EditFields = z.input<typeof editFormSchema>

export function EditUserDialog({
  user,
  onOpenChange,
  submit,
  onSaved,
}: {
  user: ManagedUser | null
  onOpenChange: (open: boolean) => void
  submit: (values: EditFields) => Promise<UserResult>
  onSaved: () => void
}) {
  const form = useForm<EditFields>({
    resolver: zodResolver(editFormSchema),
    defaultValues: { fullName: user?.fullName ?? "", role: user?.role ?? "staff" },
  })
  React.useEffect(() => {
    if (user) form.reset({ fullName: user.fullName, role: user.role })
  }, [user, form])
  const { pending, error, save } = useSave<EditFields>(form.setError, onSaved)
  const { errors } = form.formState

  return (
    <DialogShell
      open={user !== null}
      onOpenChange={onOpenChange}
      title="Sửa người dùng"
      description={user?.email}
      pending={pending}
      submitLabel="Lưu"
      onSubmit={form.handleSubmit((values) => save(() => submit(values)))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(errors.fullName)}>
          <FieldLabel htmlFor="edit-user-name">Họ tên</FieldLabel>
          <Input id="edit-user-name" autoFocus aria-invalid={Boolean(errors.fullName)} {...form.register("fullName")} />
          <FieldError errors={[errors.fullName]} />
        </Field>
        <Field data-invalid={Boolean(errors.role)}>
          <FieldLabel>Quyền</FieldLabel>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => <RoleField value={field.value} onChange={field.onChange} disabled={user?.isSelf} />}
          />
          {user?.isSelf && <FieldDescription>Bạn không thể tự bỏ quyền quản trị của mình.</FieldDescription>}
          <FieldError errors={[errors.role, error ? { message: error } : undefined]} />
        </Field>
      </FieldGroup>
    </DialogShell>
  )
}

const passwordFormSchema = z.object({ password: createUserSchema.shape.password })
type PasswordFields = z.input<typeof passwordFormSchema>

export function PasswordDialog({
  user,
  onOpenChange,
  submit,
  onSaved,
}: {
  user: ManagedUser | null
  onOpenChange: (open: boolean) => void
  submit: (values: PasswordFields) => Promise<UserResult>
  onSaved: () => void
}) {
  const form = useForm<PasswordFields>({ resolver: zodResolver(passwordFormSchema), defaultValues: { password: "" } })
  React.useEffect(() => {
    if (user) form.reset({ password: randomPassword() })
  }, [user, form])
  const { pending, error, save } = useSave<PasswordFields>(form.setError, onSaved)
  const { errors } = form.formState

  return (
    <DialogShell
      open={user !== null}
      onOpenChange={onOpenChange}
      title="Đặt lại mật khẩu"
      description={user ? `${user.fullName} · ${user.email}` : undefined}
      pending={pending}
      submitLabel="Đặt mật khẩu"
      onSubmit={form.handleSubmit((values) => save(() => submit(values)))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(errors.password || error)}>
          <FieldLabel htmlFor="reset-password">Mật khẩu mới</FieldLabel>
          <Controller
            control={form.control}
            name="password"
            render={({ field }) => (
              <PasswordInput id="reset-password" value={field.value} onChange={field.onChange} invalid={Boolean(errors.password)} />
            )}
          />
          <FieldDescription>Copy và gửi mật khẩu này cho người dùng. Mật khẩu cũ hết hiệu lực ngay.</FieldDescription>
          <FieldError errors={[errors.password, error ? { message: error } : undefined]} />
        </Field>
      </FieldGroup>
    </DialogShell>
  )
}

