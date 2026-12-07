/**
 * Image codes like `TD-000124` (CLAUDE.md §5). The number comes from the
 * `image_code_seq` sequence; codes stay editable, so they are normalised and checked here.
 */

export const DEFAULT_CODE_PREFIX = "TD"
const CODE_DIGITS = 6
/** Upper-case letters, digits and dashes; 2–32 chars; starts with a letter or digit. */
export const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,31}$/

export function formatCode(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(CODE_DIGITS, "0")}`
}

/** " td 000124 " → "TD-000124". Accents and other symbols are dropped. */
export function normalizeCode(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "D")
    .toUpperCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
}

export function isValidCode(code: string): boolean {
  return CODE_PATTERN.test(code)
}

/** Codes appearing more than once in a batch (compared after normalisation). */
export function findDuplicateCodes(codes: string[]): Set<string> {
  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const code of codes.map(normalizeCode)) {
    if (seen.has(code)) duplicates.add(code)
    seen.add(code)
  }
  return duplicates
}

/** NEXT_PUBLIC_CODE_PREFIX, validated; falls back to TD. */
export function codePrefix(value: string | undefined = process.env.NEXT_PUBLIC_CODE_PREFIX): string {
  const prefix = normalizeCode(value ?? "").replace(/-/g, "")
  return /^[A-Z0-9]{1,8}$/.test(prefix) ? prefix : DEFAULT_CODE_PREFIX
}
