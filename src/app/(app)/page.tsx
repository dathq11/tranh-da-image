import { ImagesIcon, PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { Gallery } from "@/components/gallery/gallery"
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
import type { GalleryLookups } from "@/types/gallery"

export const metadata: Metadata = { title: "Thư viện ảnh" }

export default async function LibraryPage() {
  const supabase = await createClient()
  const [countResult, colorsResult, stoneTypesResult, profilesResult] = await Promise.all([
    supabase.from("images").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("colors").select("slug, name_vi, hex").order("sort"),
    supabase.from("stone_types").select("slug, name_vi"),
    supabase.from("profiles").select("id, full_name"),
  ])

  if (countResult.error) throw new Error(`Failed to count images: ${countResult.error.code}`)
  if (colorsResult.error) throw new Error(`Failed to load colors: ${colorsResult.error.code}`)
  if (stoneTypesResult.error) throw new Error(`Failed to load stone types: ${stoneTypesResult.error.code}`)
  if (profilesResult.error) throw new Error(`Failed to load profiles: ${profilesResult.error.code}`)

  const total = countResult.count ?? 0
  const lookups: GalleryLookups = {
    colors: Object.fromEntries(colorsResult.data.map((color) => [color.slug, color])),
    stoneTypes: Object.fromEntries(stoneTypesResult.data.map((type) => [type.slug, type.name_vi])),
    profiles: Object.fromEntries(
      profilesResult.data.flatMap((profile) => (profile.full_name ? [[profile.id, profile.full_name]] : []))
    ),
  }

  return (
    <PageContainer className="gap-4">
      <PageHeader title="Thư viện ảnh" />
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
        <Gallery total={total} lookups={lookups} />
      )}
    </PageContainer>
  )
}
