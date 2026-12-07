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
  "tags",
  "postedAt",
  "createdBy",
] as const
export type TableColumnId = (typeof TABLE_COLUMN_IDS)[number]

const viewPrefsSchema = z.object({
  view: z.enum(["grid", "table"]),
  thumbSize: z.enum(THUMB_SIZES),
  fill: z.boolean(),
  density: z.enum(["compact", "normal"]),
  hiddenColumns: z.array(z.enum(TABLE_COLUMN_IDS)),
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
