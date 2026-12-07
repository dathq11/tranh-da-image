/**
 * Reads product sizes out of OCR text (CLAUDE.md §7). Pure: no I/O, fully unit-tested.
 *
 * Always returns Rộng × Cao in cm, within 5–500 cm. The machine only suggests: every
 * candidate is returned so the user can pick, best first.
 */

export const MIN_SIDE_CM = 5
export const MAX_SIDE_CM = 500
/** Bare numbers above this are millimetres (`1200x2400` → 120 × 240 cm). */
const MM_THRESHOLD = 400

export type SizeUnit = "cm" | "mm" | "m"

export type SizeCandidate = {
  w: number
  h: number
  /** Text the candidate was read from, e.g. "Cao 303. Rông 346". */
  raw: string
  /** 0–1: OCR confidence weighted by how explicit the pattern was. */
  confidence: number
}

type ParseOptions = {
  /** Tesseract's overall confidence, 0–100. Defaults to 100 (typed text). */
  ocrConfidence?: number
}

const NUM = String.raw`(?<![\d.])(\d{1,4}(?:\.\d{1,2})?)(?![\d])`
const UNIT = String.raw`(?:\s*(mm|cm|m)(?![a-z]))?`
const GAP = String.raw`[\s.,:;=*x\-]*`
const HEIGHT_LABEL = String.raw`(?:cao|ca0|chi[eề]u\s*cao|d[oọ]c)`
const WIDTH_LABEL = String.raw`(?:r\S{0,2}ng|ngang|chi[eề]u\s*r\S{0,2}ng)`

/** Pattern factors: explicit labels/units are trusted more than a bare "a x b". */
const WEIGHT = { labeled: 1, pairWithUnit: 1, pair: 0.9, prefixedDash: 0.8, misreadSeparator: 0.6 } as const
/** Candidates that needed O→0 / l→1 fixes are less certain. */
const CORRECTED_PENALTY = 0.8

/**
 * Normalises OCR output: separators to "x", decimal commas to dots, and common
 * misreads inside numbers (`12O` → `120`, `l20` → `120`). Returns whether a fix was applied.
 */
export function normalizeOcrText(text: string): { text: string; corrected: boolean } {
  let corrected = false
  const fixed = text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[×✕✖╳]/g, "x")
    // Misreads only inside digit runs, so words like "cao" or "kt" stay intact.
    .replace(/(?<![a-wyz])[0-9oil|]*\d[0-9oil|]*(?![a-wyz])/g, (run) => {
      const digits = run.replace(/o/g, "0").replace(/[il|]/g, "1")
      if (digits !== run) corrected = true
      return digits
    })
    .replace(/(\d),(\d)/g, "$1.$2")
  return { text: fixed, corrected }
}

function toCm(value: number, unit: SizeUnit | undefined, otherSide: number): number {
  if (unit === "mm") return value / 10
  if (unit === "m") return value * 100
  if (unit === "cm") return value
  // No unit: millimetres when large, metres when tiny decimals like "1.2 x 2.4".
  if (Math.max(value, otherSide) > MM_THRESHOLD) return value / 10
  if (Math.max(value, otherSide) < MIN_SIDE_CM && (value % 1 !== 0 || otherSide % 1 !== 0)) return value * 100
  return value
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function isPlausible(side: number): boolean {
  return side >= MIN_SIDE_CM && side <= MAX_SIDE_CM
}

function asUnit(value: string | undefined): SizeUnit | undefined {
  return value === "mm" || value === "cm" || value === "m" ? value : undefined
}

export function parseSizes(text: string, { ocrConfidence = 100 }: ParseOptions = {}): SizeCandidate[] {
  const { text: normalized, corrected } = normalizeOcrText(text)
  const base = Math.min(Math.max(ocrConfidence, 0), 100) / 100
  const found = new Map<string, SizeCandidate>()

  function add(rawW: string, rawH: string, unitW: SizeUnit | undefined, unitH: SizeUnit | undefined, raw: string, weight: number) {
    const a = Number(rawW)
    const b = Number(rawH)
    // A unit written once ("120 x 240 cm") applies to both sides.
    const unit = unitW ?? unitH
    const w = round1(toCm(a, unitW ?? unit, b))
    const h = round1(toCm(b, unitH ?? unit, a))
    if (!isPlausible(w) || !isPlausible(h)) return
    const confidence = round1(base * weight * (corrected ? CORRECTED_PENALTY : 1) * 100) / 100
    const key = `${w}x${h}`
    const existing = found.get(key)
    if (!existing || existing.confidence < confidence) found.set(key, { w, h, raw: raw.trim(), confidence })
  }

  // "Cao 303. Rộng 346" / "Cao 197*Rộng 303" (height first) and "Rộng 346 cao 303".
  const heightFirst = new RegExp(`${HEIGHT_LABEL}${GAP}${NUM}${UNIT}${GAP}${WIDTH_LABEL}${GAP}${NUM}${UNIT}`, "g")
  for (const m of normalized.matchAll(heightFirst)) add(m[3]!, m[1]!, asUnit(m[4]), asUnit(m[2]), m[0], WEIGHT.labeled)
  const widthFirst = new RegExp(`${WIDTH_LABEL}${GAP}${NUM}${UNIT}${GAP}${HEIGHT_LABEL}${GAP}${NUM}${UNIT}`, "g")
  for (const m of normalized.matchAll(widthFirst)) add(m[1]!, m[3]!, asUnit(m[2]), asUnit(m[4]), m[0], WEIGHT.labeled)

  // "120x240", "120 x 240 cm", "1200x2400mm", "1.2m x 2.4m", "KT: 60x120".
  const pair = new RegExp(`${NUM}${UNIT}\\s*[x*]\\s*${NUM}${UNIT}`, "g")
  for (const m of normalized.matchAll(pair)) {
    const unitW = asUnit(m[2])
    const unitH = asUnit(m[4])
    add(m[1]!, m[3]!, unitW, unitH, m[0], unitW || unitH ? WEIGHT.pairWithUnit : WEIGHT.pair)
  }

  // "297% (196%": OCR often reads "×" as "%" or "+" (seen on real photos); trusted less.
  const misread = new RegExp(`${NUM}\\s*[%+]\\s*[(\\[]?\\s*${NUM}`, "g")
  for (const m of normalized.matchAll(misread)) {
    const [a, b] = [m[1]!, m[2]!]
    // "297% (1962": the closing "%" was read as a digit. Prefer dropping it over reading millimetres.
    const strayDigit = /^\d{4}$/
    if (strayDigit.test(a) !== strayDigit.test(b) && /^\d{2,3}$/.test(strayDigit.test(a) ? b : a)) {
      const trim = (v: string) => (strayDigit.test(v) ? v.slice(0, 3) : v)
      add(trim(a), trim(b), undefined, undefined, m[0], WEIGHT.misreadSeparator)
      add(a, b, undefined, undefined, m[0], WEIGHT.misreadSeparator * 0.8)
    } else {
      add(a, b, undefined, undefined, m[0], WEIGHT.misreadSeparator)
    }
  }

  // "KT: 60-120" / "Size 60-120": a dash only counts after an explicit size prefix.
  const prefixedDash = new RegExp(`(?:kt|size|k[íi]ch\\s*th[ưu][ớo]c)\\s*:?\\s*${NUM}${UNIT}\\s*-\\s*${NUM}${UNIT}`, "g")
  for (const m of normalized.matchAll(prefixedDash)) add(m[1]!, m[3]!, asUnit(m[2]), asUnit(m[4]), m[0], WEIGHT.prefixedDash)

  return [...found.values()].sort((a, b) => b.confidence - a.confidence)
}

/** Best candidate, or null when nothing plausible was read. */
export function bestSize(candidates: SizeCandidate[]): SizeCandidate | null {
  return candidates[0] ?? null
}
