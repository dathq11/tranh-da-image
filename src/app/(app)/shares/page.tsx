import { Share2Icon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { PageContainer, PageHeader } from "@/components/layout/page-header"
import { ShareList } from "@/components/share/share-list"
import { buttonVariants } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { requireUser } from "@/lib/auth/session"
import { listShares } from "@/lib/shares/list"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Link chia sẻ" }

export default async function SharesPage() {
  const profile = await requireUser()
  const supabase = await createClient()
  const shares = await listShares(supabase)
  const isAdmin = profile.role === "admin"

  return (
    <PageContainer>
      <PageHeader
        title="Link chia sẻ"
        description={
          isAdmin
            ? "Tất cả link đã gửi khách: thu hồi, gia hạn, xem lượt xem"
            : "Các link bạn đã gửi khách: thu hồi, gia hạn, xem lượt xem"
        }
      />
      {shares.length === 0 ? (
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
      ) : (
        <ShareList shares={shares} showCreator={isAdmin} now={new Date().toISOString()} />
      )}
    </PageContainer>
  )
}
