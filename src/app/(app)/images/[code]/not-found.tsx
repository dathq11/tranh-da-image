import { ImageOffIcon } from "lucide-react"
import Link from "next/link"

import { PageContainer } from "@/components/layout/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

export default function ImageNotFound() {
  return (
    <PageContainer>
      <Empty className="border bg-surface">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ImageOffIcon aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Không tìm thấy ảnh</EmptyTitle>
          <EmptyDescription>Mã ảnh không đúng, hoặc ảnh đã bị xoá.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants()}>
            Về thư viện ảnh
          </Link>
        </EmptyContent>
      </Empty>
    </PageContainer>
  )
}
