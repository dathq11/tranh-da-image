"use client"

import { CloudUploadIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import * as React from "react"

import { useUploadBatch } from "@/components/upload/use-upload-batch"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import type { ReviewRow } from "@/lib/upload/review-state"
import { summarize } from "@/lib/upload/summary"

type UploadSession = ReturnType<typeof useUploadBatch>

const UploadSessionContext = React.createContext<UploadSession | null>(null)

/**
 * Holds the current upload batch for the whole signed-in app (design.md §6): moving to the
 * library or any other page keeps reading and saving, and a small status card shows progress
 * until the user comes back to /upload.
 */
export function UploadSessionProvider({ children }: { children: React.ReactNode }) {
  const session = useUploadBatch()
  const { rows, remove } = session
  const unsaved = rows.filter((row) => row.phase !== "saved").length
  const pathname = usePathname()

  // Everything saved while the user was elsewhere: the "Đã lưu N ảnh" toast already said so,
  // so close the batch instead of leaving a finished card on screen.
  React.useEffect(() => {
    if (pathname !== "/upload" && rows.length > 0 && unsaved === 0) remove(rows.map((row) => row.key))
  }, [pathname, rows, unsaved, remove])

  // design.md §6: warn before closing the tab or reloading with unsaved photos.
  React.useEffect(() => {
    if (unsaved === 0) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [unsaved])

  return (
    <UploadSessionContext.Provider value={session}>
      {children}
      <UploadStatusCard rows={rows} pathname={pathname} />
    </UploadSessionContext.Provider>
  )
}

export function useUploadSession(): UploadSession {
  const session = React.useContext(UploadSessionContext)
  if (!session) throw new Error("useUploadSession must be used inside UploadSessionProvider")
  return session
}

/** Floating status on every page except /upload while a batch is open. */
function UploadStatusCard({ rows, pathname }: { rows: ReviewRow[]; pathname: string }) {
  if (rows.length === 0 || pathname === "/upload") return null
  const s = summarize(rows)
  const waiting = s.total - s.saved - s.busy - s.reading - s.failed
  if (waiting + s.busy + s.reading + s.failed === 0) return null

  let icon: React.ReactNode
  let title: string
  let detail: string | null = null
  if (s.busy > 0) {
    icon = <Spinner aria-hidden className="text-primary" />
    title = `Đang lưu ${s.saved}/${s.total} ảnh`
    detail = "Bạn cứ làm việc khác, đừng đóng tab."
  } else if (s.reading > 0) {
    icon = <Spinner aria-hidden className="text-primary" />
    title = `Đang đọc ${s.reading} ảnh…`
    detail = "Đọc xong sẽ chờ bạn kiểm tra rồi bấm Lưu."
  } else if (s.failed > 0) {
    icon = <TriangleAlertIcon aria-hidden className="text-destructive" />
    title = `${s.failed} ảnh chưa lưu được`
    detail = "Mở lại để sửa và thử lại."
  } else {
    icon = <CloudUploadIcon aria-hidden className="text-primary" />
    title = `${waiting} ảnh chờ bấm Lưu`
  }

  // Phones: under the top bar (the bottom belongs to the nav and SelectionBar).
  // Desktop: bottom-right corner, clear of page toolbars and the centred SelectionBar.
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(var(--spacing-topbar)+0.5rem)] z-40 flex justify-end px-3 sm:px-4 lg:top-auto lg:right-6 lg:bottom-6 lg:left-auto lg:px-0"
    >
      <Link
        href="/upload"
        className="pointer-events-auto flex w-72 max-w-full flex-col gap-2 rounded-xl border bg-surface p-3 text-sm shadow-lg transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-2">
          <span className="grid size-5 shrink-0 place-items-center [&_svg]:size-4">{icon}</span>
          <span className="flex-1 font-medium tabular">{title}</span>
          <span className="text-xs text-primary">Mở</span>
        </span>
        {s.busy > 0 && <Progress value={s.percent} aria-label="Tiến độ lưu ảnh" />}
        {detail && <span className="hidden text-xs text-muted-foreground sm:block">{detail}</span>}
      </Link>
    </div>
  )
}
