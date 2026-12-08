"use client"

import { useQueryClient } from "@tanstack/react-query"
import * as React from "react"

import { finalizeUpload, reserveUploads } from "@/app/(app)/upload/actions"
import { toast } from "@/components/ui/toast"
import type { StandardColor } from "@/lib/color/match-color"
import { todayInVietnam } from "@/lib/date/vietnam"
import { invalidateLibrary } from "@/lib/gallery/invalidate"
import { MAX_FILES_PER_BATCH, MAX_FILE_BYTES, hasAcceptedExtension, uploadContentType } from "@/lib/image/sniff"
import { analyzeImage } from "@/lib/upload/analyze-image"
import { createLimiter } from "@/lib/upload/limiter"
import {
  reviewReducer,
  savableRows,
  toFinalizeInput,
  type FieldPatch,
  type ReviewRow,
} from "@/lib/upload/review-state"

/**
 * Drives one upload batch: reserve codes + signed URLs as soon as files are dropped,
 * analyse in the background (3 at a time), then on "Lưu tất cả" PUT each file to
 * staging with progress and finalize it on the server (3 at a time, retryable).
 *
 * Lives in UploadSessionProvider (the (app) layout), not in the /upload page, so reading
 * and saving keep going when the user opens another page.
 */

export type BatchFile = { file: File; previewUrl: string | null }

const saveLimit = createLimiter(3)

export function useUploadBatch() {
  const queryClient = useQueryClient()
  const [rows, dispatch] = React.useReducer(reviewReducer, [])
  const files = React.useRef(new Map<string, BatchFile>())
  // Set by the /upload page, which loads the catalog; read when photos are analysed.
  const standardColors = React.useRef<StandardColor[]>([])
  const setStandardColors = React.useCallback((colors: StandardColor[]) => {
    standardColors.current = colors
  }, [])
  const rowsRef = React.useRef(rows)
  React.useEffect(() => {
    rowsRef.current = rows
  }, [rows])

  // Free object URLs when the app layout unmounts (sign out).
  React.useEffect(() => {
    const map = files.current
    return () => {
      for (const entry of map.values()) if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl)
      map.clear()
      void import("@/lib/ocr/tesseract").then((m) => m.releaseOcr())
    }
  }, [])

  const reserve = React.useCallback(async (keys: string[]) => {
    const list = keys.flatMap((key) => {
      const entry = files.current.get(key)
      return entry ? [{ key, name: entry.file.name, size: entry.file.size }] : []
    })
    if (list.length === 0) return
    const result = await reserveUploads({ files: list.map(({ name, size }) => ({ name, size })) }).catch(() => null)
    if (result?.ok) {
      dispatch({ type: "reserved", keys: list.map((f) => f.key), reservations: result.items })
    } else {
      dispatch({
        type: "reserve-failed",
        keys: list.map((f) => f.key),
        error: result?.error ?? "Mất kết nối. Vui lòng thử lại.",
      })
    }
  }, [])

  const addFiles = React.useCallback(
    (incoming: File[]) => {
      const rejected: string[] = []
      const room = MAX_FILES_PER_BATCH - files.current.size
      const accepted: File[] = []
      for (const file of incoming) {
        if (!hasAcceptedExtension(file.name) && !file.type.startsWith("image/")) rejected.push(`${file.name}: không phải ảnh`)
        else if (file.size > MAX_FILE_BYTES) rejected.push(`${file.name}: vượt quá 25MB`)
        else if (accepted.length >= room) rejected.push(`${file.name}: tối đa ${MAX_FILES_PER_BATCH} ảnh mỗi lần`)
        else accepted.push(file)
      }
      if (rejected.length > 0) {
        toast.add({
          type: "warning",
          title: `Bỏ qua ${rejected.length} tệp`,
          description: rejected.slice(0, 3).join(" · ") + (rejected.length > 3 ? " …" : ""),
        })
      }
      if (accepted.length === 0) return

      const added = accepted.map((raw) => {
        // Clipboard images arrive as "image.png" with no useful name.
        const file = hasAcceptedExtension(raw.name)
          ? raw
          : new File([raw], `anh-dan-${Date.now()}.${raw.type.split("/")[1] ?? "png"}`, { type: raw.type })
        const key = crypto.randomUUID()
        files.current.set(key, { file, previewUrl: URL.createObjectURL(file) })
        return { key, file }
      })
      dispatch({
        type: "add",
        rows: added.map(({ key, file }) => ({ key, fileName: file.name, fileSize: file.size })),
        postedAt: todayInVietnam(new Date()),
      })
      void reserve(added.map((a) => a.key))
      for (const { key, file } of added) {
        void analyzeImage(file, standardColors.current).then((result) => {
          if (!files.current.has(key)) return
          if (!result.decoded) {
            const entry = files.current.get(key)
            if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl)
            files.current.set(key, { file, previewUrl: null })
          }
          dispatch({ type: "analyzed", key, result })
        })
      }
    },
    [reserve]
  )

  const saveRow = React.useCallback(async (row: ReviewRow): Promise<boolean> => {
    const entry = files.current.get(row.key)
    if (!entry || !row.reservation) return false
    if (!row.uploaded) {
      dispatch({ type: "phase", key: row.key, phase: "uploading", progress: 0 })
      try {
        await putWithProgress(row.reservation.uploadUrl, entry.file, (progress) =>
          dispatch({ type: "phase", key: row.key, phase: "uploading", progress })
        )
        dispatch({ type: "uploaded", key: row.key })
      } catch {
        dispatch({ type: "failed", key: row.key, error: "Tải ảnh lên thất bại. Kiểm tra mạng rồi thử lại." })
        return false
      }
    }
    dispatch({ type: "phase", key: row.key, phase: "saving", progress: 100 })
    const result = await finalizeUpload(toFinalizeInput(row)).catch(() => null)
    if (result?.ok) {
      dispatch({ type: "saved", key: row.key, code: result.code })
      void invalidateLibrary(queryClient)
      return true
    }
    dispatch({
      type: "failed",
      key: row.key,
      error: result?.error ?? "Mất kết nối. Vui lòng thử lại.",
      field: result && !result.ok ? result.field : undefined,
    })
    return false
  }, [queryClient])

  const saveAll = React.useCallback(async () => {
    const targets = savableRows(rowsRef.current)
    if (targets.length === 0) return
    const results = await Promise.all(targets.map((row) => saveLimit(() => saveRow(row))))
    const saved = results.filter(Boolean).length
    const failed = results.length - saved
    if (saved > 0) toast.add({ type: "success", title: `Đã lưu ${saved} ảnh` })
    if (failed > 0) toast.add({ type: "error", title: `${failed} ảnh chưa lưu được`, description: "Sửa lỗi ở từng dòng rồi bấm Thử lại." })
  }, [saveRow])

  const retry = React.useCallback(
    (key: string) => {
      const row = rowsRef.current.find((r) => r.key === key)
      if (!row) return
      if (!row.reservation) void reserve([key])
      else void saveLimit(() => saveRow(row))
    },
    [reserve, saveRow]
  )

  const remove = React.useCallback((keys: string[]) => {
    for (const key of keys) {
      const entry = files.current.get(key)
      if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl)
      files.current.delete(key)
    }
    dispatch({ type: "remove", keys })
    // Batch cleared: free the OCR workers until the next drop.
    if (files.current.size === 0) void import("@/lib/ocr/tesseract").then((m) => m.releaseOcr())
  }, [])

  const edit = React.useCallback((key: string, patch: FieldPatch) => dispatch({ type: "edit", key, patch }), [])
  const applySelected = React.useCallback((patch: FieldPatch) => dispatch({ type: "apply-selected", patch }), [])
  const select = React.useCallback((key: string, selected: boolean) => dispatch({ type: "select", key, selected }), [])
  const selectAll = React.useCallback((selected: boolean) => dispatch({ type: "select-all", selected }), [])
  const previewUrl = React.useCallback((key: string) => files.current.get(key)?.previewUrl ?? null, [])

  return { rows, setStandardColors, addFiles, edit, applySelected, select, selectAll, saveAll, retry, remove, previewUrl }
}

function putWithProgress(url: string, file: File, onProgress: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("PUT", url)
    xhr.setRequestHeader("Content-Type", uploadContentType(file))
    xhr.setRequestHeader("x-upsert", "true")
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)))
    }
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`HTTP ${xhr.status}`)))
    xhr.onerror = () => reject(new Error("Network error"))
    xhr.send(file)
  })
}
