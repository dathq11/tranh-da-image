import "server-only"

import { randomBytes } from "node:crypto"

/** rule.md §8: 16 random bytes → 22-char base64url token. Never logged. */
export function generateShareToken(): string {
  return randomBytes(16).toString("base64url")
}
