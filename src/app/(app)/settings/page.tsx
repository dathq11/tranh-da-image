import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { requireUser } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Cài đặt" }

export default async function SettingsPage() {
  const profile = await requireUser()
  const supabase = await createClient()

  const [colorsResult, stoneTypesResult] = await Promise.all([
    supabase.from("colors").select("slug, name_vi, hex").order("sort"),
    supabase.from("stone_types").select("slug, name_vi").order("name_vi"),
  ])

  if (colorsResult.error) throw new Error(`Failed to load colors: ${colorsResult.error.code}`)
  if (stoneTypesResult.error) {
    throw new Error(`Failed to load stone types: ${stoneTypesResult.error.code}`)
  }

  const isAdmin = profile.role === "admin"

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Cài đặt"
        description={
          isAdmin
            ? "Danh mục màu và loại đá dùng cho bộ lọc và gợi ý tự động"
            : "Danh mục màu và loại đá (chỉ quản trị viên được sửa)"
        }
      />

      <section aria-labelledby="colors-heading" className="flex flex-col gap-3 rounded-lg border bg-surface p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="colors-heading" className="text-lg">Bảng màu chuẩn</h2>
          <Badge variant="secondary">{colorsResult.data.length} màu</Badge>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {colorsResult.data.map((color) => (
            <li key={color.slug} className="flex items-center gap-2 text-sm">
              <span
                aria-hidden
                className="size-7 shrink-0 rounded-full border"
                // Swatch color comes from data — the one allowed inline color (rule.md §4).
                style={{ backgroundColor: color.hex }}
              />
              <span className="truncate">{color.name_vi}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="stone-types-heading" className="flex flex-col gap-3 rounded-lg border bg-surface p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="stone-types-heading" className="text-lg">Loại đá</h2>
          <Badge variant="secondary">{stoneTypesResult.data.length} loại</Badge>
        </div>
        <ul className="flex flex-wrap gap-2">
          {stoneTypesResult.data.map((type) => (
            <li key={type.slug}>
              <Badge variant="outline" className="h-8 px-3 text-sm">{type.name_vi}</Badge>
            </li>
          ))}
        </ul>
      </section>
    </PageContainer>
  )
}
