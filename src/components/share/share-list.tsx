"use client"

import { CopyIcon, EllipsisVerticalIcon, ExternalLinkIcon, ImageIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"

import { extendShare, revokeShare, setShareDownload } from "@/app/(app)/shares/actions"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { todayInVietnam } from "@/lib/date/vietnam"
import { formatPostedAt } from "@/lib/gallery/format"
import type { ShareListItem } from "@/lib/shares/list"
import { sharePath, shareStatus, type ShareActionResult, type ShareStatus } from "@/lib/shares/schema"

const FILTERS = { active: "Đang mở", expired: "Hết hạn", all: "Tất cả" } as const
type Filter = keyof typeof FILTERS

const formatDay = (iso: string) => formatPostedAt(todayInVietnam(new Date(iso)))

function StatusBadge({ status, expiresAt }: { status: ShareStatus; expiresAt: string | null }) {
  if (status.kind === "never") return <Badge variant="secondary">Không hết hạn</Badge>
  if (status.kind === "expired") return <Badge variant="destructive">Hết hạn</Badge>
  return (
    <Badge variant="outline" title={expiresAt ? `Đến hết ${formatDay(expiresAt)}` : undefined}>
      Còn {status.daysLeft} ngày
    </Badge>
  )
}

/** /shares (CLAUDE.md §6.7): revoke, extend, toggle downloads, view counts. */
type ShareListProps = {
  shares: ShareListItem[]
  showCreator: boolean
  /** Server time of the render, so server and client agree on every badge. */
  now: string
}

export function ShareList({ shares, showCreator, now: nowIso }: ShareListProps) {
  const router = useRouter()
  const [filter, setFilter] = React.useState<Filter>("active")
  const [revoking, setRevoking] = React.useState<ShareListItem | null>(null)
  const [pending, startTransition] = React.useTransition()
  const now = React.useMemo(() => new Date(nowIso), [nowIso])

  const rows = shares.map((share) => ({ share, status: shareStatus(share.expiresAt, now) }))
  const counts = {
    active: rows.filter((row) => row.status.kind !== "expired").length,
    expired: rows.filter((row) => row.status.kind === "expired").length,
    all: rows.length,
  }
  const visible = rows.filter(({ status }) =>
    filter === "all" ? true : filter === "expired" ? status.kind === "expired" : status.kind !== "expired"
  )

  function run(action: () => Promise<ShareActionResult>, success: string) {
    startTransition(async () => {
      const result = await action().catch(() => null)
      if (result?.ok) {
        toast.add({ type: "success", title: success })
        router.refresh()
      } else {
        toast.add({ type: "error", title: "Chưa thực hiện được", description: result?.error ?? "Mất kết nối. Vui lòng thử lại." })
      }
    })
  }

  async function copy(share: ShareListItem) {
    const url = new URL(sharePath(share.token), window.location.origin).toString()
    try {
      await navigator.clipboard.writeText(url)
      toast.add({ type: "success", title: "Đã copy link — dán vào Zalo để gửi khách" })
    } catch {
      toast.add({ type: "error", title: "Không copy được", description: url })
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ToggleGroup
        aria-label="Lọc link"
        variant="outline"
        spacing={0}
        value={[filter]}
        onValueChange={(value) => {
          const next = value[0]
          if (next === "active" || next === "expired" || next === "all") setFilter(next)
        }}
        className="w-fit"
      >
        {(Object.keys(FILTERS) as Filter[]).map((key) => (
          <ToggleGroupItem key={key} value={key} className="tabular">
            {FILTERS[key]} ({counts[key]})
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {visible.length === 0 ? (
        <p className="rounded-lg border bg-surface p-6 text-center text-sm text-muted-foreground">
          {filter === "expired" ? "Không có link nào hết hạn." : "Không có link nào đang mở."}
        </p>
      ) : (
        <ul aria-busy={pending} className="flex flex-col divide-y rounded-lg border bg-surface">
          {visible.map(({ share, status }) => (
            <li key={share.id} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:px-4">
              <Previews share={share} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate text-sm font-medium">{share.title ?? "Không có tiêu đề"}</p>
                <p className="text-xs text-muted-foreground tabular">
                  {[
                    `${share.imageCount} ảnh`,
                    `tạo ${formatDay(share.createdAt)}`,
                    `${share.viewCount} lượt xem`,
                    share.allowDownload ? "cho tải ảnh" : "không cho tải",
                    showCreator ? share.creatorName : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <StatusBadge status={status} expiresAt={share.expiresAt} />
              <div className="flex items-center gap-1">
                <Button variant="outline" size="lg" onClick={() => void copy(share)} disabled={status.kind === "expired"}>
                  <CopyIcon aria-hidden />
                  Copy link
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-lg" aria-label={`Thao tác với link ${share.title ?? "không có tiêu đề"}`} />}
                  >
                    <EllipsisVerticalIcon aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => window.open(sharePath(share.token), "_blank", "noopener")}>
                        <ExternalLinkIcon aria-hidden />
                        Mở trang khách xem
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>{status.kind === "expired" ? "Mở lại link" : "Gia hạn"} (tính từ hôm nay)</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => run(() => extendShare({ id: share.id, expiry: "7" }), "Đã gia hạn 7 ngày")}>
                        7 ngày
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => run(() => extendShare({ id: share.id, expiry: "30" }), "Đã gia hạn 30 ngày")}>
                        30 ngày
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => run(() => extendShare({ id: share.id, expiry: "never" }), "Link không còn hết hạn")}>
                        Không hết hạn
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        onClick={() =>
                          run(
                            () => setShareDownload({ id: share.id, allowDownload: !share.allowDownload }),
                            share.allowDownload ? "Đã tắt tải ảnh" : "Đã cho phép tải ảnh"
                          )
                        }
                      >
                        {share.allowDownload ? "Không cho khách tải ảnh" : "Cho phép khách tải ảnh"}
                      </DropdownMenuItem>
                      {status.kind !== "expired" && (
                        <DropdownMenuItem variant="destructive" onClick={() => setRevoking(share)}>
                          Thu hồi link
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Thu hồi link “{revoking?.title ?? "Không có tiêu đề"}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Khách mở link sẽ thấy “Link đã hết hạn”. Bạn có thể mở lại bằng “Gia hạn”.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ link</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const target = revoking
                setRevoking(null)
                if (target) run(() => revokeShare(target.id), "Đã thu hồi link")
              }}
            >
              Thu hồi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Previews({ share }: { share: ShareListItem }) {
  return (
    <div aria-hidden className="flex shrink-0 -space-x-3">
      {share.previews.length === 0 ? (
        <span className="flex size-12 items-center justify-center rounded-md border bg-surface-muted">
          <ImageIcon className="size-4 text-muted-foreground" />
        </span>
      ) : (
        share.previews.map((preview) =>
          preview.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- tiny signed thumbnail stack
            <img
              key={preview.code}
              src={preview.url}
              alt=""
              width={48}
              height={48}
              className="size-12 rounded-md border-2 border-surface bg-surface-muted object-cover"
            />
          ) : (
            <span key={preview.code} className="size-12 rounded-md border-2 border-surface bg-surface-muted" />
          )
        )
      )}
    </div>
  )
}
