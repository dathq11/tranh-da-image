import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/layout/page-header"
import { UploadWorkspace } from "@/components/upload/upload-workspace"
import { requireRole } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Tải ảnh lên" }

export default async function UploadPage() {
  await requireRole("admin", "staff")
  const supabase = await createClient()
  const [colorsResult, stoneTypesResult] = await Promise.all([
    supabase.from("colors").select("slug, name_vi, hex").order("sort"),
    supabase.from("stone_types").select("slug, name_vi").order("name_vi"),
  ])
  if (colorsResult.error) throw new Error(`Failed to load colors: ${colorsResult.error.code}`)
  if (stoneTypesResult.error) throw new Error(`Failed to load stone types: ${stoneTypesResult.error.code}`)

  return (
    <PageContainer className="gap-4">
      <PageHeader
        title="Tải ảnh lên"
        description="Hệ thống tự gợi ý kích thước và màu — bạn kiểm tra lại rồi bấm Lưu."
      />
      <UploadWorkspace
        colors={colorsResult.data}
        stoneTypes={stoneTypesResult.data.map((t) => ({ slug: t.slug, name: t.name_vi }))}
      />
    </PageContainer>
  )
}
