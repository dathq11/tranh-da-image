"use client"

import { ChevronDownIcon, CopyIcon, DownloadIcon, Link2Icon, XIcon } from "lucide-react"
import * as React from "react"

import { copyImageWithToast } from "@/components/selection/copy-with-toast"
import { ShareDialog } from "@/components/selection/share-dialog"
import { useZipDownload } from "@/components/selection/use-zip-download"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import type { Selection } from "@/lib/selection/selection"

type SelectionBarProps = {
  selection: Selection
  onClear: () => void
}

/**
 * design.md §8: floating bar while ≥ 1 photo is selected — count · Tải ZIP · Tạo link chia sẻ ·
 * Copy ảnh (single photo) · Bỏ chọn. Sits above the bottom nav on phones.
 */
export function SelectionBar({ selection, onClear }: SelectionBarProps) {
  const [shareOpen, setShareOpen] = React.useState(false)
  const zip = useZipDownload()
  const items = React.useMemo(() => [...selection.values()], [selection])
  const count = items.length
  const single = count === 1 ? items[0] : undefined

  if (count === 0 && !shareOpen && !zip.progress) return null

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom)+0.5rem)] z-40 flex justify-center px-2 lg:bottom-6 lg:pl-sidebar-rail 2xl:pl-sidebar-wide">
        <div
          role="toolbar"
          aria-label="Thao tác với ảnh đã chọn"
          className="pointer-events-auto flex max-w-full items-center gap-1 rounded-xl border bg-surface p-1.5 shadow-lg duration-200 animate-in fade-in slide-in-from-bottom-4 motion-reduce:animate-none sm:gap-2 sm:p-2"
        >
          <p aria-live="polite" className="px-2 text-sm font-medium whitespace-nowrap tabular">
            {count} <span className="hidden sm:inline">ảnh</span> đã chọn
          </p>

          {zip.progress ? (
            <div className="flex items-center gap-2" role="status">
              <Progress
                value={zip.progress.done}
                max={zip.progress.total}
                aria-label="Tiến độ tải ZIP"
                className="w-20 sm:w-32"
              />
              <span className="text-xs text-muted-foreground tabular whitespace-nowrap">
                {zip.progress.done}/{zip.progress.total}
              </span>
              <Button variant="outline" size="lg" onClick={zip.cancel}>
                Huỷ
              </Button>
            </div>
          ) : (
            <ButtonGroup>
              <Button variant="outline" size="lg" onClick={() => void zip.start(items, "original")} aria-label={count === 1 ? "Tải ảnh gốc" : "Tải ZIP ảnh gốc"}>
                <DownloadIcon aria-hidden />
                <span className="hidden sm:inline">{count === 1 ? "Tải ảnh" : "Tải ZIP"}</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="outline" size="icon-lg" aria-label="Chọn loại ảnh tải về" />}>
                  <ChevronDownIcon aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" side="top" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>{count === 1 ? "Tải ảnh" : "Tải ZIP"}</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => void zip.start(items, "original")}>Ảnh gốc (chất lượng cao nhất)</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void zip.start(items, "medium")}>Bản nhẹ 1600px (gửi Zalo nhanh)</DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </ButtonGroup>
          )}

          <Button size="lg" onClick={() => setShareOpen(true)} disabled={count === 0}>
            <Link2Icon aria-hidden />
            Tạo link<span className="hidden md:inline"> chia sẻ</span>
          </Button>

          {single && (
            <Button variant="outline" size="lg" onClick={() => void copyImageWithToast(single.code)} aria-label={`Copy ảnh ${single.code}`}>
              <CopyIcon aria-hidden />
              <span className="hidden sm:inline">Copy ảnh</span>
            </Button>
          )}

          <Button variant="ghost" size="icon-lg" onClick={onClear} aria-label="Bỏ chọn tất cả (Esc)" disabled={Boolean(zip.progress)}>
            <XIcon aria-hidden />
          </Button>
        </div>
      </div>
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} images={items} />
    </>
  )
}
