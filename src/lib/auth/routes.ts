export const LOGIN_PATH = "/login"
export const HOME_PATH = "/"

/** Paths reachable without a session: login and the customer share page. */
const PUBLIC_PREFIXES = [LOGIN_PATH, "/s/"] as const

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`)
  )
}

const INTERNAL_ORIGIN = "http://internal.invalid"

/**
 * Sanitises a post-login redirect target so it can only point inside this app
 * (prevents open redirects such as `?next=//evil.com` or `/\t/evil.com`, which
 * browsers read as `//evil.com` because they drop tabs and newlines from URLs).
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || /[\u0000-\u001f\u007f\\]/.test(next)) return HOME_PATH
  let url: URL
  try {
    url = new URL(next, INTERNAL_ORIGIN)
  } catch {
    return HOME_PATH
  }
  if (url.origin !== INTERNAL_ORIGIN || next.startsWith("//")) return HOME_PATH
  if (isPublicPath(url.pathname)) return HOME_PATH
  return `${url.pathname}${url.search}${url.hash}`
}
