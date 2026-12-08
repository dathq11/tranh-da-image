import type { NextRequest } from "next/server"

import { getPublicEnv } from "@/lib/env"
import { buildCsp, createNonce } from "@/lib/security/csp"
import { updateSession } from "@/lib/supabase/proxy"

export async function proxy(request: NextRequest) {
  const nonce = createNonce()
  const csp = buildCsp({
    nonce,
    supabaseUrl: getPublicEnv().NEXT_PUBLIC_SUPABASE_URL,
    isDev: process.env.NODE_ENV !== "production",
  })
  return updateSession(request, { csp, nonce })
}

export const config = {
  matcher: [
    // Everything except static assets and image optimisation.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
}
