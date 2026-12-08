import { ClockIcon, LinkIcon } from "lucide-react"
import type { Metadata } from "next"
import { connection } from "next/server"

import { Brand } from "@/components/layout/brand"
import { ShareGallery } from "@/components/share/share-gallery"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { openPublicShare, publicShareTitle } from "@/lib/shares/public"

type Props = { params: Promise<{ token: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection()
  const { token } = await params
  return {
    title: (await publicShareTitle(token)) ?? "Mẫu tranh đá",
    // rule.md §8: never indexed; the token must not leak through the Referer header.
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
  }
}

/** Customer page (CLAUDE.md §6.7, design.md §9). Public: no session, read-only, expires. */
export default async function SharePage({ params }: Props) {
  // Every visit is checked against the expiry and counted: never prerender or cache this page.
  await connection()
  const { token } = await params
  const result = await openPublicShare(token)

  if (result.status === "ok") return <ShareGallery token={token} share={result.share} />

  const expired = result.status === "expired"
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 px-4 py-10">
      <Brand href={null} />
      <Empty className="flex-none border bg-surface">
        <EmptyHeader>
          <EmptyMedia variant="icon">{expired ? <ClockIcon aria-hidden /> : <LinkIcon aria-hidden />}</EmptyMedia>
          <EmptyTitle>{expired ? "Link đã hết hạn" : "Link không tồn tại"}</EmptyTitle>
          <EmptyDescription>
            {expired
              ? "Link xem mẫu này đã hết hạn hoặc đã được thu hồi. Anh/chị vui lòng nhắn nhân viên để nhận link mới nhé."
              : "Link có thể bị gõ sai hoặc đã bị xoá. Anh/chị vui lòng kiểm tra lại hoặc nhắn nhân viên để nhận link mới."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
