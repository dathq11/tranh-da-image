import { UploadIcon } from "lucide-react"
import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/layout/page-header"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export const metadata: Metadata = { title: "Tải ảnh lên" }

export default function UploadPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Tải ảnh lên"
        description="JPG, PNG, HEIC, WebP · tối đa 50 ảnh, 25MB/ảnh"
      />
      <Empty className="min-h-80 border-2 bg-surface">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UploadIcon aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Kéo thả ảnh vào đây hoặc chọn ảnh</EmptyTitle>
          <EmptyDescription>
            Khu vực tải lên hàng loạt sẽ được thêm ở bước “Upload hàng loạt” (CLAUDE.md Phase 1 · mục 4).
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PageContainer>
  )
}
