/**
 * Reuses signed Storage URLs while they still have life left. A signed URL changes every time it
 * is signed, and the browser caches images by URL, so re-signing on every visit re-downloads every
 * thumbnail. Reusing the URL lets the HTTP cache answer instead.
 *
 * In the browser the cache is also kept in localStorage, so reopening the app within the hour still
 * hits the cache. Signed URLs are never logged (rule.md).
 */

type Entry = { url: string; until: number }

const STORAGE_KEY = "stone-gallery:signed-thumbs"

export class SignedUrlCache {
  private entries = new Map<string, Entry>()
  private loaded = false

  constructor(
    /** How long a URL is handed out again after signing; keep well under its TTL. */
    private readonly reuseMs: number,
    private readonly max = 3000,
    private readonly persist = typeof window !== "undefined"
  ) {}

  get(path: string, now = Date.now()): string | null {
    this.load()
    const entry = this.entries.get(path)
    if (!entry) return null
    if (entry.until <= now) {
      this.entries.delete(path)
      return null
    }
    return entry.url
  }

  setMany(urls: Map<string, string>, now = Date.now()) {
    if (urls.size === 0) return
    this.load()
    if (this.entries.size + urls.size > this.max) this.prune(now)
    for (const [path, url] of urls) this.entries.set(path, { url, until: now + this.reuseMs })
    this.save()
  }

  private prune(now: number) {
    for (const [path, entry] of this.entries) if (entry.until <= now) this.entries.delete(path)
    if (this.entries.size > this.max / 2) this.entries.clear()
  }

  private load() {
    if (this.loaded) return
    this.loaded = true
    if (!this.persist) return
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const now = Date.now()
      for (const [path, entry] of Object.entries(JSON.parse(raw) as Record<string, Entry>)) {
        if (typeof entry?.url === "string" && typeof entry.until === "number" && entry.until > now) {
          this.entries.set(path, entry)
        }
      }
    } catch {
      // Private mode, quota or corrupt data: run without persistence.
    }
  }

  private save() {
    if (!this.persist) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(this.entries)))
    } catch {
      // Quota exceeded: the in-memory cache still works.
    }
  }
}
