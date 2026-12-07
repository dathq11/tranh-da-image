import type { Metadata } from "next"

import { Brand } from "@/components/layout/brand"
import { LoginForm } from "@/app/(auth)/login/login-form"

export const metadata: Metadata = { title: "Đăng nhập" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const next = typeof params.next === "string" ? params.next : undefined

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Brand className="self-center" />
        <div className="flex flex-col gap-6 rounded-lg border bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-1 text-center">
            <h1 className="text-xl">Đăng nhập</h1>
            <p className="text-sm text-muted-foreground">
              Dùng tài khoản nội bộ do quản trị viên cấp
            </p>
          </div>
          <LoginForm next={next} />
        </div>
      </div>
    </main>
  )
}
