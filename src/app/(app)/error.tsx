"use client"

import { TriangleAlertIcon } from "lucide-react"

import { PageContainer } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageContainer>
      <Empty className="border bg-surface">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-destructive/10 text-destructive">
            <TriangleAlertIcon aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Không tải được dữ liệu</EmptyTitle>
          <EmptyDescription>
            Có thể do mất kết nối mạng. Kiểm tra mạng rồi bấm “Thử lại”.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="lg" onClick={reset}>
            Thử lại
          </Button>
        </EmptyContent>
      </Empty>
    </PageContainer>
  )
}
