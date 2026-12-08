"use client"

import * as React from "react"
import { z } from "zod"

import { useLocalStorageState } from "@/hooks/use-local-storage"
import { THUMB_SIZES } from "@/lib/gallery/grid-layout"

export const TABLE_COLUMN_IDS = [
  "thumb",
  "code",
  "colors",
  "size",
  "orientation",
  "stoneType",
  "note",
  "postedAt",
  "createdBy",
] as const
export type TableColumnId = (typeof TABLE_COLUMN_IDS)[number]

const viewPrefsSchema = z.object({
  view: z.enum(["grid", "table"]),
  // "S" was removed; read it as Nhỏ ("M") instead of resetting every preference.
  thumbSize: z.preprocess((size) => (size === "S" ? "M" : size), z.enum(THUMB_SIZES)),
  fill: z.boolean(),
  density: z.enum(["compact", "normal"]),
  // Drop ids of columns that no longer exist (e.g. "tags") instead of resetting every preference.
  hiddenColumns: z
    .array(z.string())
    .transform((ids) => ids.filter((id): id is TableColumnId => (TABLE_COLUMN_IDS as readonly string[]).includes(id))),
})

export type ViewPrefs = z.infer<typeof viewPrefsSchema>

const DEFAULT_PREFS: ViewPrefs = {
  view: "grid",
  thumbSize: "M",
  fill: false,
  density: "normal",
  hiddenColumns: [],
}

const STORAGE_KEY = "stone-gallery:view-prefs"

/** Per-device display preferences (view, thumbnail size, …) remembered in localStorage. */
export function useViewPrefs() {
  const [prefs, setPrefs] = useLocalStorageState(STORAGE_KEY, viewPrefsSchema, DEFAULT_PREFS)
  const update = React.useCallback(
    (patch: Partial<ViewPrefs>) => setPrefs({ ...prefs, ...patch }),
    [prefs, setPrefs]
  )
  return [prefs, update] as const
}
