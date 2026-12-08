import { ArrowLeftIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ImageDetail } from "@/components/image-detail/image-detail"
import { SimilarImages, SimilarImagesSkeleton } from "@/components/image-detail/similar-images"
import { PageContainer } from "@/components/layout/page-header"
import { buttonVariants } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { isValidCode, normalizeCode } from "@/lib/code/generate-code"
import { todayInVietnam } from "@/lib/date/vietnam"
import { getImageByCode, getNeighbours, getSimilarImages, signMediumUrl } from "@/lib/images/detail"
import { createClient } from "@/lib/supabase/server"

type PageProps = {
  params: Promise<{ code: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params
  return { title: normalizeCode(decodeURIComponent(code)) }
}

/** Rebuilds "?a=1&b=2" from the page's search params so links keep the library's filters. */
function toQuery(searchParams: Record<string, string | string[] | undefined>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(searchParams)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, v)
  }
  const query = params.toString()
  return query ? `?${query}` : ""
}

/** CLAUDE.md Phase 1 · 5 / design.md §7: image detail. */
export default async function ImageDetailPage({ params, searchParams }: PageProps) {
  const code = normalizeCode(decodeURIComponent((await params).code))
  if (!isValidCode(code)) notFound()
  const search = await searchParams

  const supabase = await createClient()
  // The session check and the image row don't depend on each other (RLS guards the row).
  const [profile, image] = await Promise.all([requireUser(), getImageByCode(supabase, code)])
  if (!image) notFound()

  const [mediumUrl, neighbours, colorsResult, typesResult, creatorResult] = await Promise.all([
    signMediumUrl(supabase, image.medium_path),
    getNeighbours(supabase, image, search),
    supabase.from("colors").select("slug, name_vi, hex").order("sort"),
    supabase.from("stone_types").select("slug, name_vi").order("name_vi"),
    image.created_by
      ? supabase.from("profiles").select("full_name").eq("id", image.created_by).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ])
  if (colorsResult.error) throw new Error(`Failed to load colors: ${colorsResult.error.code}`)
  if (typesResult.error) throw new Error(`Failed to load stone types: ${typesResult.error.code}`)

  // Sign the neighbours' photos now so the browser can fetch them before ←/→ is pressed.
  const [prevMediumUrl, nextMediumUrl] = await Promise.all([
    neighbours.prev ? signMediumUrl(supabase, neighbours.prev.mediumPath) : null,
    neighbours.next ? signMediumUrl(supabase, neighbours.next.mediumPath) : null,
  ])
  const query = toQuery(search)
  const colors = colorsResult.data

  return (
    <PageContainer className="gap-6">
      <Link href={`/${query}`} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2 w-fit" })}>
        <ArrowLeftIcon aria-hidden />
        Thư viện ảnh
      </Link>
      <ImageDetail
        // Remount after a save so the optimistic state restarts from the server's values.
        key={`${image.id}:${image.updated_at}`}
        image={image}
        mediumUrl={mediumUrl}
        colors={colors}
        stoneTypes={typesResult.data.map((t) => ({ slug: t.slug, name: t.name_vi }))}
        creatorName={creatorResult.data?.full_name ?? null}
        canDelete={profile.role === "admin" || image.created_by === profile.id}
        today={todayInVietnam(new Date())}
        query={query}
        prevCode={neighbours.prev?.code ?? null}
        nextCode={neighbours.next?.code ?? null}
        preloadUrls={[prevMediumUrl, nextMediumUrl].filter((url): url is string => url !== null)}
      />
      {/* Streams in after the photo so it never holds up the page. */}
      <Suspense fallback={<SimilarImagesSkeleton />}>
        <SimilarSection imageId={image.id} colors={colors} query={query} />
      </Suspense>
    </PageContainer>
  )
}

async function SimilarSection({
  imageId,
  colors,
  query,
}: {
  imageId: string
  colors: { slug: string; name_vi: string; hex: string }[]
  query: string
}) {
  const supabase = await createClient()
  const similar = await getSimilarImages(supabase, imageId)
  return <SimilarImages images={similar} colors={Object.fromEntries(colors.map((c) => [c.slug, c]))} query={query} />
}
