/**
 * Calendar days in Asia/Ho_Chi_Minh (posted_at is a date there). Plain module with no
 * client-only imports, so Server Actions and client components can both use it.
 */

export const VIETNAM_TIME_ZONE = "Asia/Ho_Chi_Minh"

/** "yyyy-MM-dd" for `now` as seen in Vietnam, regardless of the device's timezone. */
export function todayInVietnam(now: Date): string {
  // en-CA formats as yyyy-MM-dd.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: VIETNAM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}
