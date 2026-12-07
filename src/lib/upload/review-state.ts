import { findDuplicateCodes, isValidCode, normalizeCode } from "@/lib/code/generate-code"
import { MAX_SIDE_CM, MIN_SIDE_CM } from "@/lib/ocr/parse-size"
import type { LocatedCandidate } from "@/lib/ocr/read-lines"
import type { AnalysisResult } from "@/lib/upload/analyze-image"
import type { FinalizeInput, Reservation } from "@/lib/upload/schema"

/**
 * State of the upload review table (design.md §6). Pure reducer so the rules — which
 * fields keep the "✦ Tự động" badge, when a row is ready — are unit-tested.
 */

/** Size suggestions below this confidence get the warning border (design.md §6). */
export const LOW_CONFIDENCE = 0.6

export type Phase = "pending" | "uploading" | "saving" | "saved" | "error"
export type EditableField = "code" | "colors" | "size" | "stoneType" | "tags" | "postedAt"

export type ReviewRow = {
  key: string
  fileName: string
  fileSize: number
  /** From reserveUploads; null until reserved (or after reserving failed). */
  reservation: Reservation | null
  analyzed: boolean
  /** Source bytes are in staging: a retry only needs finalizeUpload. */
  uploaded: boolean

  code: string
  colors: string[]
  sizeW: number | null
  sizeH: number | null
  sizeRaw: string | null
  stoneType: string | null
  tags: string[]
  postedAt: string

  /** Fields still holding the machine's suggestion (cleared once the user edits them). */
  auto: { code: boolean; colors: boolean; size: boolean }
  sizeConfidence: number | null
  candidates: LocatedCandidate[]
  colorShares: Record<string, number>
  paletteHex: string[]
  ocrStatus: FinalizeInput["ocrStatus"]
  ocrText: string | null
  ocrConfidence: number | null
  /** False when this browser cannot decode the file (HEIC outside Safari): no preview. */
  decoded: boolean

  phase: Phase
  progress: number
  error: string | null
  fieldError: { field: EditableField; message: string } | null
  selected: boolean
}

export type FieldPatch = Partial<Pick<ReviewRow, "code" | "colors" | "stoneType" | "tags" | "postedAt">> & {
  size?: { w: number | null; h: number | null; raw?: string | null }
}

export type ReviewAction =
  | { type: "add"; rows: { key: string; fileName: string; fileSize: number }[]; postedAt: string }
  | { type: "reserved"; keys: string[]; reservations: Reservation[] }
  | { type: "reserve-failed"; keys: string[]; error: string }
  | { type: "analyzed"; key: string; result: AnalysisResult }
  | { type: "edit"; key: string; patch: FieldPatch }
  | { type: "apply-selected"; patch: FieldPatch }
  | { type: "select"; key: string; selected: boolean }
  | { type: "select-all"; selected: boolean }
  | { type: "phase"; key: string; phase: Phase; progress?: number }
  | { type: "uploaded"; key: string }
  | { type: "saved"; key: string; code: string }
  | { type: "failed"; key: string; error: string; field?: string }
  | { type: "remove"; keys: string[] }

export function newRow(key: string, fileName: string, fileSize: number, postedAt: string): ReviewRow {
  return {
    key,
    fileName,
    fileSize,
    reservation: null,
    analyzed: false,
    uploaded: false,
    code: "",
    colors: [],
    sizeW: null,
    sizeH: null,
    sizeRaw: null,
    stoneType: null,
    tags: [],
    postedAt,
    auto: { code: false, colors: false, size: false },
    sizeConfidence: null,
    candidates: [],
    colorShares: {},
    paletteHex: [],
    ocrStatus: "pending",
    ocrText: null,
    ocrConfidence: null,
    decoded: true,
    phase: "pending",
    progress: 0,
    error: null,
    fieldError: null,
    selected: false,
  }
}

const EDITABLE: Phase[] = ["pending", "error"]
export const isEditable = (row: ReviewRow) => EDITABLE.includes(row.phase)

function applyPatch(row: ReviewRow, patch: FieldPatch): ReviewRow {
  if (!isEditable(row)) return row
  const next = { ...row, auto: { ...row.auto } }
  const touched: EditableField[] = []
  if (patch.code !== undefined) {
    next.code = patch.code
    next.auto.code = false
    touched.push("code")
  }
  if (patch.colors !== undefined) {
    next.colors = patch.colors
    next.auto.colors = false
    touched.push("colors")
  }
  if (patch.size !== undefined) {
    next.sizeW = patch.size.w
    next.sizeH = patch.size.h
    next.sizeRaw = patch.size.raw ?? null
    // Picking one of the OCR candidates keeps it a (confirmed) suggestion.
    const candidate = row.candidates.find((c) => c.w === patch.size!.w && c.h === patch.size!.h)
    next.auto.size = Boolean(candidate && patch.size.raw === candidate.raw)
    next.sizeConfidence = next.auto.size ? candidate!.confidence : null
    touched.push("size")
  }
  if (patch.stoneType !== undefined) {
    next.stoneType = patch.stoneType
    touched.push("stoneType")
  }
  if (patch.tags !== undefined) {
    next.tags = patch.tags
    touched.push("tags")
  }
  if (patch.postedAt !== undefined) {
    next.postedAt = patch.postedAt
    touched.push("postedAt")
  }
  if (next.fieldError && touched.includes(next.fieldError.field)) next.fieldError = null
  if (next.phase === "error" && !next.fieldError) next.error = null
  return next
}

function update(rows: ReviewRow[], key: string, fn: (row: ReviewRow) => ReviewRow): ReviewRow[] {
  return rows.map((row) => (row.key === key ? fn(row) : row))
}

const FIELD_ALIASES: Record<string, EditableField> = { sizeW: "size", sizeH: "size" }

export function reviewReducer(rows: ReviewRow[], action: ReviewAction): ReviewRow[] {
  switch (action.type) {
    case "add":
      return [...rows, ...action.rows.map((r) => newRow(r.key, r.fileName, r.fileSize, action.postedAt))]
    case "reserved": {
      const byKey = new Map(action.keys.map((key, i) => [key, action.reservations[i]]))
      return rows.map((row) => {
        const reservation = byKey.get(row.key)
        if (!reservation) return row
        const keepCode = row.code !== "" && !row.auto.code
        return {
          ...row,
          reservation,
          code: keepCode ? row.code : reservation.code,
          auto: { ...row.auto, code: !keepCode },
          phase: row.phase === "error" && !row.fieldError ? "pending" : row.phase,
          error: row.fieldError ? row.error : null,
        }
      })
    }
    case "reserve-failed": {
      const keys = new Set(action.keys)
      return rows.map((row) => (keys.has(row.key) ? { ...row, phase: "error", error: action.error } : row))
    }
    case "analyzed":
      return update(rows, action.key, (row) => {
        const { result } = action
        const best = result.candidates[0]
        const next: ReviewRow = {
          ...row,
          analyzed: true,
          decoded: result.decoded,
          candidates: result.candidates,
          colorShares: result.colorShares,
          paletteHex: result.paletteHex,
          ocrStatus: result.ocrStatus,
          ocrText: result.ocrText,
          ocrConfidence: result.ocrConfidence,
          auto: { ...row.auto },
        }
        // Never overwrite something the user already typed while the analysis ran.
        if (row.colors.length === 0 && result.colors.length > 0) {
          next.colors = result.colors
          next.auto.colors = true
        }
        if (row.sizeW === null && best) {
          next.sizeW = best.w
          next.sizeH = best.h
          next.sizeRaw = best.raw
          next.sizeConfidence = best.confidence
          next.auto.size = true
        }
        return next
      })
    case "edit":
      return update(rows, action.key, (row) => applyPatch(row, action.patch))
    case "apply-selected":
      return rows.map((row) => (row.selected ? applyPatch(row, action.patch) : row))
    case "select":
      return update(rows, action.key, (row) => ({ ...row, selected: action.selected }))
    case "select-all":
      return rows.map((row) => ({ ...row, selected: action.selected && row.phase !== "saved" }))
    case "phase":
      return update(rows, action.key, (row) => ({
        ...row,
        phase: action.phase,
        progress: action.progress ?? row.progress,
        error: null,
        fieldError: null,
      }))
    case "uploaded":
      return update(rows, action.key, (row) => ({ ...row, uploaded: true, progress: 100 }))
    case "saved":
      return update(rows, action.key, (row) => ({ ...row, phase: "saved", code: action.code, selected: false }))
    case "failed":
      return update(rows, action.key, (row) => {
        const field = action.field ? (FIELD_ALIASES[action.field] ?? action.field) : null
        const known = ["code", "colors", "size", "stoneType", "tags", "postedAt"].includes(field ?? "")
        return {
          ...row,
          phase: "error",
          error: action.error,
          fieldError: known ? { field: field as EditableField, message: action.error } : null,
        }
      })
    case "remove": {
      const keys = new Set(action.keys)
      return rows.filter((row) => !keys.has(row.key))
    }
  }
}

/** Client-side checks shown inline before anything is sent (the server validates again). */
export function rowProblems(row: ReviewRow, duplicateCodes: Set<string>): Partial<Record<EditableField, string>> {
  const problems: Partial<Record<EditableField, string>> = {}
  const code = normalizeCode(row.code)
  if (!isValidCode(code)) problems.code = "Mã chỉ gồm chữ in hoa, số và dấu gạch"
  else if (duplicateCodes.has(code)) problems.code = "Mã bị trùng trong danh sách"
  if ((row.sizeW === null) !== (row.sizeH === null)) problems.size = "Nhập đủ cả Rộng và Cao"
  else if (
    row.sizeW !== null &&
    row.sizeH !== null &&
    [row.sizeW, row.sizeH].some((v) => !Number.isFinite(v) || v < MIN_SIDE_CM || v > MAX_SIDE_CM)
  ) {
    problems.size = `Kích thước từ ${MIN_SIDE_CM} đến ${MAX_SIDE_CM} cm`
  }
  if (row.fieldError) problems[row.fieldError.field] = row.fieldError.message
  return problems
}

export function duplicateCodesOf(rows: ReviewRow[]): Set<string> {
  return findDuplicateCodes(rows.filter((r) => r.code).map((r) => normalizeCode(r.code)))
}

/** Rows "Lưu tất cả" will send: reserved, analysed (or failed to), not saved, no inline errors. */
export function savableRows(rows: ReviewRow[]): ReviewRow[] {
  const duplicates = duplicateCodesOf(rows)
  return rows.filter(
    (row) =>
      row.reservation !== null &&
      row.analyzed &&
      isEditable(row) &&
      Object.keys(rowProblems(row, duplicates)).length === 0
  )
}

export function toFinalizeInput(row: ReviewRow): FinalizeInput {
  if (!row.reservation) throw new Error("Row is not reserved")
  return {
    imageId: row.reservation.imageId,
    sourcePath: row.reservation.sourcePath,
    code: row.code,
    colors: row.colors,
    paletteHex: row.paletteHex,
    sizeW: row.sizeW,
    sizeH: row.sizeH,
    sizeRaw: row.sizeRaw,
    stoneType: row.stoneType,
    tags: row.tags,
    postedAt: row.postedAt,
    ocrStatus: row.ocrStatus === "pending" ? "skipped" : row.ocrStatus,
    ocrText: row.ocrText,
    ocrConfidence: row.ocrConfidence,
  }
}

/** "vân mây, bóng ,  vân mây" → ["vân mây", "bóng"] */
export function parseTags(input: string): string[] {
  return [...new Set(input.split(/[,;\n]/).map((t) => t.trim().replace(/\s+/g, " ")).filter(Boolean))].slice(0, 20)
}
