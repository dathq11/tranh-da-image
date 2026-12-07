import { Share2Icon } from "lucide-react"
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

export const metadata: Metadata = { title: "Link chia sẻ" }

export default function SharesPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Link chia sẻ"
        description="Quản lý các link đã gửi khách: thu hồi, gia hạn, xem lượt xem"
      />
      <Empty className="border bg-surface">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Share2Icon aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Chưa có link chia sẻ nào</EmptyTitle>
          <EmptyDescription>
            Chọn ảnh trong thư viện rồi bấm “Tạo link chia sẻ” để gửi khách qua Zalo.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Mở thư viện
          </Link>
        </EmptyContent>
      </Empty>
    </PageContainer>
  )
}
