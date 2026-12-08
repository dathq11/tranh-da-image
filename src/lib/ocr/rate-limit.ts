/**
 * Sliding-window limit per user for /api/ocr (rule.md §AI vision OCR). In-memory, so it is
 * per server instance: enough to stop a runaway client from running up the OpenAI bill.
 */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  return function allow(key: string): boolean {
    const t = now()
    const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs)
    if (recent.length >= limit) {
      hits.set(key, recent)
      return false
    }
    recent.push(t)
    hits.set(key, recent)
    // Keep the map from growing with users who stopped uploading.
    if (hits.size > 1000) for (const [k, v] of hits) if (!v.some((at) => t - at < windowMs)) hits.delete(k)
    return true
  }
}
