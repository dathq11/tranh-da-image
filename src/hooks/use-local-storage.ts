import * as React from "react"
import type { z } from "zod"

/**
 * localStorage-backed state validated with zod (rule.md §10: always try/catch).
 * Uses useSyncExternalStore so the server render and first client render agree
 * (both use `fallback`), then switches to the stored value without an effect.
 */
export function useLocalStorageState<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T
): [T, (next: T) => void] {
  const fallbackRef = React.useRef(fallback)
  // Cache the parsed value per raw string so getSnapshot stays referentially stable.
  const cacheRef = React.useRef<{ raw: string | null; value: T } | null>(null)

  const getSnapshot = React.useCallback((): T => {
    const raw = readRaw(key)
    const cached = cacheRef.current
    if (cached && cached.raw === raw) return cached.value
    const value = parse(raw, schema) ?? fallbackRef.current
    cacheRef.current = { raw, value }
    return value
  }, [key, schema])

  const value = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => fallbackRef.current
  )

  const setValue = React.useCallback(
    (next: T) => {
      const raw = JSON.stringify(next)
      try {
        window.localStorage.setItem(key, raw)
        memory.delete(key)
      } catch {
        // Private mode / quota exceeded: keep the value in memory for this tab.
        memory.set(key, raw)
      }
      notify()
    },
    [key]
  )

  return [value, setValue]
}

const listeners = new Set<() => void>()
/** Fallback store when localStorage is unavailable or full. */
const memory = new Map<string, string>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = () => listener()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

function notify() {
  for (const listener of listeners) listener()
}

function readRaw(key: string): string | null {
  const inMemory = memory.get(key)
  if (inMemory !== undefined) return inMemory
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function parse<T>(raw: string | null, schema: z.ZodType<T>): T | null {
  if (raw === null) return null
  try {
    const result = schema.safeParse(JSON.parse(raw))
    return result.success ? result.data : null
  } catch {
    return null
  }
}
