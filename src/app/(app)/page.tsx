import { ImagesIcon, PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { PageContainer, PageHeader } from "@/components/layout/page-header"
import { buttonVariants } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Thư viện ảnh" }

const countFormatter = new Intl.NumberFormat("vi-VN")

export default async function LibraryPage() {
  const supabase = await createClient()
  const { count, error } = await supabase
    .from("images")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)

  if (error) throw new Error(`Failed to count images: ${error.code}`)

  const total = count ?? 0

  return (
    <PageContainer>
      <PageHeader
        title="Thư viện ảnh"
        description={`${countFormatter.format(total)} ảnh mẫu`}
      />
      {total === 0 ? (
        <Empty className="border bg-surface">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ImagesIcon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Chưa có ảnh mẫu nào</EmptyTitle>
            <EmptyDescription>
              Tải ảnh mẫu đá lên, hệ thống sẽ gợi ý kích thước và màu sắc giúp bạn.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/upload" className={buttonVariants({ size: "lg" })}>
              <PlusIcon aria-hidden />
              Tải ảnh lên
            </Link>
          </EmptyContent>
        </Empty>
      ) : (
        <p className="text-sm text-muted-foreground">
          Lưới ảnh và bộ lọc sẽ được thêm ở bước “Thư viện ảnh” (CLAUDE.md Phase 1 · mục 2).
        </p>
      )}
    </PageContainer>
  )
}
