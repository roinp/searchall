/**
 * Tiny in-memory TTL cache with in-flight request de-duplication.
 * Lives per warm serverless instance; the CDN (Cache-Control s-maxage) is the
 * shared layer in front of it.
 */
interface Entry<T> {
  value: T;
  expires: number;
}

const MAX_ENTRIES = 500;

export class TtlCache<T> {
  private store = new Map<string, Entry<T>>();
  private inflight = new Map<string, Promise<T>>();

  constructor(private ttlMs: number) {}

  get(key: string): T | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expires < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: T): void {
    if (this.store.size >= MAX_ENTRIES) {
      // Map preserves insertion order: drop the oldest entry.
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, { value, expires: Date.now() + this.ttlMs });
  }

  /** Returns a cached value, joins an identical in-flight request, or runs `load`. */
  async getOrLoad(key: string, load: () => Promise<T>, shouldCache: (v: T) => boolean = () => true): Promise<T> {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    const pending = this.inflight.get(key);
    if (pending) return pending;
    const p = load()
      .then((v) => {
        if (shouldCache(v)) this.set(key, v);
        return v;
      })
      .finally(() => this.inflight.delete(key));
    this.inflight.set(key, p);
    return p;
  }
}
