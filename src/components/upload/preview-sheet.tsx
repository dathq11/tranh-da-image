"use client"

import { ImageOffIcon } from "lucide-react"

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { ReviewRow } from "@/lib/upload/review-state"

type PreviewSheetProps = {
  row: ReviewRow | null
  previewUrl: string | null
  onOpenChange: (open: boolean) => void
}

/** design.md §6: large preview with the area OCR read the size from outlined, to cross-check. */
export function PreviewSheet({ row, previewUrl, onOpenChange }: PreviewSheetProps) {
  const candidate = row
    ? (row.candidates.find((c) => c.w === row.sizeW && c.h === row.sizeH) ?? row.candidates[0])
    : undefined

  return (
    <Sheet open={row !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl data-[side=right]:lg:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="font-mono">{row?.code || row?.fileName}</SheetTitle>
          <SheetDescription className="truncate">
            {row?.fileName}
            {candidate && ` · Đọc được: “${candidate.raw}”`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 items-start justify-center overflow-auto p-4 pt-0">
          {row && previewUrl ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL, never optimised */}
              <img src={previewUrl} alt={`Xem trước ${row.fileName}`} className="block max-h-[80vh] w-auto rounded-lg" />
              {candidate?.box && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute rounded-sm border-2 border-accent-auto bg-accent-auto/15 shadow-[0_0_0_2px_rgb(255_255_255/0.7)]"
                  style={{
                    left: `${candidate.box.x * 100}%`,
                    top: `${candidate.box.y * 100}%`,
                    width: `${candidate.box.w * 100}%`,
                    height: `${candidate.box.h * 100}%`,
                  }}
                />
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-muted-foreground">
              <ImageOffIcon aria-hidden className="size-8" />
              Trình duyệt này không xem trước được ảnh (thường là HEIC). Ảnh vẫn được tải lên bình thường.
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
