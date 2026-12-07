"use client"

import * as React from "react"
import { z } from "zod"

import { EMPTY_SELECTION, MAX_SELECTION, type Selection } from "@/lib/selection/selection"

/**
 * Library selection kept outside React so it survives filter changes and a round trip to a
 * detail page, and in sessionStorage so a reload of the tab keeps it (rule.md §10: try/catch).
 */

const STORAGE_KEY = "stone-gallery:selection"
const storedSchema = z.array(z.object({ id: z.string().max(64), code: z.string().max(32) })).max(MAX_SELECTION)

let current: Selection | null = null
const listeners = new Set<() => void>()

function load(): Selection {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_SELECTION
    const parsed = storedSchema.safeParse(JSON.parse(raw))
    return parsed.success ? new Map(parsed.data.map((item) => [item.id, item])) : EMPTY_SELECTION
  } catch {
    return EMPTY_SELECTION
  }
}

/** Latest selection, for event handlers that must not re-subscribe on every change. */
export function getSelection(): Selection {
  current ??= load()
  return current
}

function getServerSnapshot(): Selection {
  return EMPTY_SELECTION
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setSelection(next: Selection) {
  current = next
  try {
    if (next.size === 0) window.sessionStorage.removeItem(STORAGE_KEY)
    else window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...next.values()]))
  } catch {
    // Storage unavailable (private mode, quota): the selection still lives for this page.
  }
  for (const listener of listeners) listener()
}

export function useSelectionStore(): Selection {
  return React.useSyncExternalStore(subscribe, getSelection, getServerSnapshot)
}
