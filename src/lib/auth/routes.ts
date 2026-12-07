export const LOGIN_PATH = "/login"
export const HOME_PATH = "/"

/** Paths reachable without a session: login and the customer share page. */
const PUBLIC_PREFIXES = [LOGIN_PATH, "/s/"] as const

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`)
  )
}

/**
 * Sanitises a post-login redirect target so it can only point inside this app
 * (prevents open redirects such as `?next=//evil.com`).
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return HOME_PATH
  }
  if (isPublicPath(next)) return HOME_PATH
  return next
}
