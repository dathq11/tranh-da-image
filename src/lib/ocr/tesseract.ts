import type { Scheduler } from "tesseract.js"

import type { OcrLine } from "@/lib/ocr/read-lines"

/**
 * Browser OCR with tesseract.js (CLAUDE.md §3). Each Tesseract worker is a Web Worker;
 * a scheduler spreads jobs across up to 3 of them (rule.md §7). Loaded lazily so the
 * library page never pays for it.
 *
 * Assets (worker, WASM core, English LSTM data) come from tesseract.js's defaults on
 * cdn.jsdelivr.net, pinned to the installed versions; next.config.ts allows that host.
 * English data still reads digits, "x", "cm" and the label words ("Cao", "Rong").
 */

const WORKERS = 3

export type OcrResult = { text: string; confidence: number; lines: OcrLine[] }

let schedulerPromise: Promise<Scheduler> | null = null

async function createOcrScheduler(): Promise<Scheduler> {
  const { createScheduler, createWorker, OEM, PSM } = await import("tesseract.js")
  const scheduler = createScheduler()
  const workers = await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      const worker = await createWorker("eng", OEM.LSTM_ONLY)
      // Labels are scattered over a busy photo: sparse text finds them best.
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
      return worker
    })
  )
  for (const worker of workers) scheduler.addWorker(worker)
  return scheduler
}

function getScheduler(): Promise<Scheduler> {
  schedulerPromise ??= createOcrScheduler().catch((error: unknown) => {
    // Allow a later retry (e.g. the CDN was briefly unreachable).
    schedulerPromise = null
    throw error
  })
  return schedulerPromise
}

export async function recognize(image: Blob): Promise<OcrResult> {
  const scheduler = await getScheduler()
  const { data } = await scheduler.addJob("recognize", image, {}, { text: true, blocks: true })
  const lines: OcrLine[] = (data.blocks ?? []).flatMap((block) =>
    block.paragraphs.flatMap((paragraph) =>
      paragraph.lines.map((line) => ({ text: line.text, confidence: line.confidence, bbox: line.bbox }))
    )
  )
  return { text: data.text, confidence: data.confidence, lines }
}

/** Frees the OCR workers (≈ tens of MB) when leaving the upload page. */
export async function releaseOcr(): Promise<void> {
  const pending = schedulerPromise
  schedulerPromise = null
  if (pending) await (await pending.catch(() => null))?.terminate()
}
