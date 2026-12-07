"use client"

import * as React from "react"

import { getSelection, setSelection, useSelectionStore } from "@/components/selection/selection-store"
import { toast } from "@/components/ui/toast"
import {
  EMPTY_SELECTION,
  MAX_SELECTION,
  deselectAll,
  selectAll,
  selectRange,
  visibleState,
  type SelectedImage,
  type SelectionChange,
} from "@/lib/selection/selection"

export type SelectOptions = { range: boolean }
export type GallerySelection = ReturnType<typeof useGallerySelection>

function apply(change: SelectionChange) {
  setSelection(change.selection)
  if (change.dropped > 0) {
    toast.add({
      type: "warning",
      title: `Chỉ chọn được tối đa ${MAX_SELECTION} ảnh`,
      description: `${change.dropped} ảnh chưa được chọn. Gửi bớt rồi chọn tiếp nhé.`,
    })
  }
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(target.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu]"))

/**
 * Library multi-select (design.md §4.1): click/Space toggles, Shift+click selects a range of
 * the visible results, Ctrl/Cmd+A selects every loaded result, Esc clears.
 */
export function useGallerySelection(visible: readonly SelectedImage[]) {
  const selection = useSelectionStore()
  const anchor = React.useRef<string | null>(null)
  const visibleRef = React.useRef(visible)
  React.useEffect(() => {
    visibleRef.current = visible
  })

  const select = React.useCallback((image: SelectedImage, { range }: SelectOptions) => {
    // Shift+click also extends the browser's text selection; drop it so the grid is not highlighted.
    if (range) window.getSelection()?.removeAllRanges()
    apply(selectRange(getSelection(), visibleRef.current, range ? anchor.current : null, image))
    anchor.current = image.id
  }, [])

  const toggleAllVisible = React.useCallback(() => {
    const current = getSelection()
    if (visibleState(current, visibleRef.current) === "all") setSelection(deselectAll(current, visibleRef.current))
    else apply(selectAll(current, visibleRef.current))
  }, [])

  const clear = React.useCallback(() => {
    anchor.current = null
    setSelection(EMPTY_SELECTION)
  }, [])

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || isTyping(event.target)) return
      if (event.key.toLowerCase() === "a" && (event.ctrlKey || event.metaKey) && !event.altKey) {
        if (visibleRef.current.length === 0) return
        event.preventDefault()
        apply(selectAll(getSelection(), visibleRef.current))
      } else if (event.key === "Escape" && getSelection().size > 0) {
        clear()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [clear])

  return {
    selection,
    selectionMode: selection.size > 0,
    headerState: visibleState(selection, visible),
    select,
    toggleAllVisible,
    clear,
  }
}
