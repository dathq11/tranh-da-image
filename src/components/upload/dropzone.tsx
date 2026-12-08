"use client"

import { ImagePlusIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"

type DropzoneProps = {
  onFiles: (files: File[]) => void
  /** Compact strip above the review table once files were added. */
  compact?: boolean
}

/** design.md §6 step 1: drag & drop, file picker, and Ctrl+V paste anywhere on the page. */
export function Dropzone({ onFiles, compact = false }: DropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const depth = React.useRef(0)

  React.useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null
      // Let text fields paste text normally.
      if (target?.closest("input, textarea, [contenteditable=true]")) return
      const pasted = [...(event.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"))
      if (pasted.length > 0) {
        event.preventDefault()
        onFiles(pasted)
      }
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [onFiles])

  return (
    <div
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return
        event.preventDefault()
        depth.current += 1
        setDragging(true)
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault()
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setDragging(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        depth.current = 0
        setDragging(false)
        const dropped = [...event.dataTransfer.files]
        if (dropped.length > 0) onFiles(dropped)
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-surface text-center transition-colors",
        compact ? "flex-row flex-wrap gap-x-3 gap-y-1 px-4 py-3 text-sm" : "min-h-72 px-6 py-10",
        dragging && "border-primary bg-primary/5"
      )}
    >
      {!compact && (
        <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
          <ImagePlusIcon aria-hidden className="size-6" />
        </span>
      )}
      <p className={cn(compact ? "text-muted-foreground" : "text-base font-medium")}>
        {compact ? "Thả thêm ảnh vào đây hoặc" : "Kéo thả ảnh vào đây hoặc"}{" "}
        <Button variant="link" className="h-auto p-0 text-[length:inherit]" onClick={() => inputRef.current?.click()}>
          chọn ảnh
        </Button>
      </p>
      <p className="text-sm text-muted-foreground">
        JPG, PNG, HEIC, WebP · tối đa 200 ảnh, 25MB/ảnh
        <span className="hidden lg:inline">
          {" "}
          · dán ảnh bằng <Kbd>Ctrl</Kbd> <Kbd>V</Kbd>
        </span>
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          const picked = [...(event.target.files ?? [])]
          event.target.value = ""
          if (picked.length > 0) onFiles(picked)
        }}
      />
    </div>
  )
}
