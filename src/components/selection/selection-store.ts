"use client"

import * as React from "react"

import { EMPTY_SELECTION, type Selection } from "@/lib/selection/selection"

/**
 * Library selection kept in memory, outside React, so it survives a round trip to a detail page
 * (client-side navigation). It is deliberately not persisted: reloading the tab starts with
 * nothing selected.
 */

/** Written by an earlier version that kept the selection across reloads; cleared once on load. */
const LEGACY_STORAGE_KEY = "stone-gallery:selection"

let current: Selection = EMPTY_SELECTION
const listeners = new Set<() => void>()

if (typeof window !== "undefined") {
  try {
    window.sessionStorage.removeItem(LEGACY_STORAGE_KEY)
  } catch {
    // Storage unavailable (private mode): nothing to clean up.
  }
}

/** Latest selection, for event handlers that must not re-subscribe on every change. */
export function getSelection(): Selection {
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
  for (const listener of listeners) listener()
}

export function useSelectionStore(): Selection {
  return React.useSyncExternalStore(subscribe, getSelection, getServerSnapshot)
}
