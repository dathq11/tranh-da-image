import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/layout/page-header"
import { CatalogEditor } from "@/components/settings/catalog-editor"
import { UserManager } from "@/components/settings/user-manager"
import { requireUser } from "@/lib/auth/session"
import { loadUsers } from "@/lib/settings/load-users"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Cài đặt" }

export default async function SettingsPage() {
  const profile = await requireUser()
  const supabase = await createClient()

  const isAdmin = profile.role === "admin"

  const [colorsResult, stoneTypesResult, users] = await Promise.all([
    supabase.from("colors").select("slug, name_vi, hex").order("sort"),
    supabase.from("stone_types").select("slug, name_vi").order("name_vi"),
    isAdmin ? loadUsers(profile.id) : null,
  ])

  if (colorsResult.error) throw new Error(`Failed to load colors: ${colorsResult.error.code}`)
  if (stoneTypesResult.error) {
    throw new Error(`Failed to load stone types: ${stoneTypesResult.error.code}`)
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Cài đặt"
        description={
          isAdmin
            ? "Người dùng, danh mục màu và loại đá dùng cho bộ lọc và gợi ý tự động"
            : "Danh mục màu và loại đá (chỉ quản trị viên được sửa)"
        }
      />

      {users && <UserManager users={users} />}

      <CatalogEditor
        canEdit={isAdmin}
        colors={colorsResult.data.map((color) => ({ slug: color.slug, name: color.name_vi, hex: color.hex }))}
        stoneTypes={stoneTypesResult.data.map((type) => ({ slug: type.slug, name: type.name_vi }))}
      />
    </PageContainer>
  )
}
