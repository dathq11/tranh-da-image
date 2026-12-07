import { z } from "zod"

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128),
  next: z.string().optional(),
})

export type SignInInput = z.input<typeof signInSchema>

export type ActionResult = { ok: true } | { ok: false; error: string }
