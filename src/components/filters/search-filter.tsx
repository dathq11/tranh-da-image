"use client"

import { SearchIcon, XIcon } from "lucide-react"
import * as React from "react"

import type { SetFilters } from "@/components/filters/use-gallery-filters"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"

const DEBOUNCE_MS = 250

/**
 * Quick search by code / name (title) / description (note): every word must match, accents ignored. Typing is kept in a local draft and pushed to
 * the URL after 250 ms (CLAUDE.md Phase 1 · 3), so each keystroke doesn't refetch.
 */
export function SearchFilter({
  value,
  setFilters,
  onEnter,
}: {
  value: string
  setFilters: SetFilters
  /** Enter pressed: the panel uses it to apply the draft at once. */
  onEnter?: (q: string) => void
}) {
  const [draft, setDraft] = React.useState(value)
  const [committed, setCommitted] = React.useState(value)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  // Follow external changes (chip removed, ⌘K search) without an effect.
  if (value !== committed) {
    setCommitted(value)
    setDraft(value)
  }

  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function commit(next: string) {
    if (timer.current) clearTimeout(timer.current)
    const trimmed = next.trim()
    setCommitted(trimmed)
    setFilters({ q: trimmed || null })
  }

  function onChange(next: string) {
    setDraft(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => commit(next), DEBOUNCE_MS)
  }

  return (
    <InputGroup className="h-10 bg-surface">
      <InputGroupAddon>
        <SearchIcon aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        enterKeyHint="search"
        aria-label="Tìm theo mã, tên hoặc mô tả"
        placeholder="Mã, tên, mô tả…"
        value={draft}
        // Our own clear button replaces the browser's search cancel ✕.
        className="[&::-webkit-search-cancel-button]:appearance-none"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commit(draft)
            onEnter?.(draft.trim())
          }
        }}
      />
      {draft && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Xoá tìm kiếm"
            onClick={() => {
              setDraft("")
              commit("")
            }}
          >
            <XIcon aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
