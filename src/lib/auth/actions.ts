"use server"

import { redirect } from "next/navigation"

import { LOGIN_PATH, safeNextPath } from "@/lib/auth/routes"
import { signInSchema, type ActionResult } from "@/lib/auth/schema"
import { createClient } from "@/lib/supabase/server"

export async function signIn(input: unknown): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Email hoặc mật khẩu không hợp lệ" }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    if (error.code === "invalid_credentials") {
      return { ok: false, error: "Sai email hoặc mật khẩu. Kiểm tra lại rồi thử lần nữa." }
    }
    console.error("[auth] sign-in failed", error.code, error.status)
    return { ok: false, error: "Không đăng nhập được lúc này. Vui lòng thử lại sau ít phút." }
  }

  redirect(safeNextPath(parsed.data.next))
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()
  if (error) console.error("[auth] sign-out failed", error.code, error.status)
  redirect(LOGIN_PATH)
}
