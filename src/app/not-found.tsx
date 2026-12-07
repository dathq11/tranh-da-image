import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm font-medium text-muted-foreground tabular">404</p>
      <h1 className="text-xl">Không tìm thấy trang</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Đường dẫn có thể đã bị đổi hoặc không còn tồn tại.
      </p>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        Về thư viện
      </Link>
    </main>
  )
}
