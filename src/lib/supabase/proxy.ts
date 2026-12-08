import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { HOME_PATH, LOGIN_PATH, isPublicPath } from "@/lib/auth/routes"
import { getPublicEnv } from "@/lib/env"
import { NONCE_HEADER } from "@/lib/security/csp"
import type { Database } from "@/types/database"

type Security = { csp: string; nonce: string }

/**
 * Passes the request on with the CSP + nonce headers (Next.js reads the nonce from the request's
 * CSP header while rendering) and sends the same CSP to the browser. Cookies set on `request`
 * travel in its cookie header, so they are forwarded too.
 */
function forward(request: NextRequest, { csp, nonce }: Security) {
  const headers = new Headers(request.headers)
  headers.set(NONCE_HEADER, nonce)
  headers.set("Content-Security-Policy", csp)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

/**
 * Refreshes the Supabase session cookie on every request and guards private routes.
 * Called from src/proxy.ts.
 */
export async function updateSession(request: NextRequest, security: Security) {
  let response = forward(request, security)
  const env = getPublicEnv()

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value)
          }
          response = forward(request, security)
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options)
          }
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value)
          }
        },
      },
    }
  )

  // getClaims() validates the JWT; do not run code between client creation and this call.
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims?.sub)
  const { pathname, search } = request.nextUrl

  if (!isSignedIn && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = LOGIN_PATH
    url.search = ""
    url.searchParams.set("next", `${pathname}${search}`)
    return redirectWithCookies(url, response)
  }

  if (isSignedIn && pathname === LOGIN_PATH) {
    const url = request.nextUrl.clone()
    url.pathname = HOME_PATH
    url.search = ""
    return redirectWithCookies(url, response)
  }

  return response
}

function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url)
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie)
  }
  return redirect
}
