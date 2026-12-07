"use client"

import * as React from "react"

export type DetailShortcuts = {
  onEdit?: () => void
  onDownload?: () => void
  onCopy?: () => void
  onPrev?: () => void
  onNext?: () => void
}

/** design.md §7: E sửa, D tải, C copy ảnh, ←/→ ảnh trước/sau. Ignored while typing or in a dialog. */
export function useDetailShortcuts(shortcuts: DetailShortcuts, enabled: boolean) {
  const latest = React.useRef(shortcuts)
  React.useEffect(() => {
    latest.current = shortcuts
  })

  React.useEffect(() => {
    if (!enabled) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu]")) return
      const handler = {
        e: latest.current.onEdit,
        d: latest.current.onDownload,
        c: latest.current.onCopy,
        ArrowLeft: latest.current.onPrev,
        ArrowRight: latest.current.onNext,
      }[event.key.length === 1 ? event.key.toLowerCase() : event.key]
      if (!handler) return
      event.preventDefault()
      handler()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [enabled])
}
