import type { ReviewRow } from "@/lib/upload/review-state"

export type UploadSummary = {
  total: number
  saved: number
  /** Being uploaded or finalized right now. */
  busy: number
  /** Still being read (colours/size) or waiting for a code. */
  reading: number
  failed: number
  /** Save progress 0–100 over the whole batch. */
  percent: number
}

export function summarize(rows: ReviewRow[]): UploadSummary {
  let saved = 0
  let busy = 0
  let reading = 0
  let failed = 0
  let progress = 0
  for (const row of rows) {
    if (row.phase === "saved") saved++
    else if (row.phase === "uploading" || row.phase === "saving") {
      busy++
      progress += row.phase === "saving" ? 100 : (row.progress ?? 0)
    } else if (row.phase === "error") failed++
    else if (!row.analyzed || !row.reservation) reading++
  }
  const percent = rows.length === 0 ? 0 : Math.round((saved * 100 + progress) / rows.length)
  return { total: rows.length, saved, busy, reading, failed, percent }
}
