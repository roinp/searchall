import type { ApiError, ExploreResponse, Lang, RecommendRequest, RecommendResponse } from '../../shared/types';

export class ApiFailure extends Error {
  constructor(public code: ApiError['code'] | 'ABORTED') {
    super(code);
  }
}

const CLIENT_TTL = 2 * 60_000;
const responseCache = new Map<string, { at: number; data: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

/** Merges a caller's abort signal with a hard timeout. */
function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const t = AbortSignal.timeout(ms);
  if (!signal) return t;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, t]);
  const c = new AbortController();
  const abort = () => c.abort();
  signal.addEventListener('abort', abort, { once: true });
  t.addEventListener('abort', abort, { once: true });
  return c.signal;
}

async function request<T>(url: string, init: RequestInit, timeoutMs: number, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: withTimeout(signal, timeoutMs) });
  } catch (err) {
    if (signal?.aborted) throw new ApiFailure('ABORTED');
    if (err instanceof DOMException && err.name === 'TimeoutError') throw new ApiFailure('TIMEOUT');
    throw new ApiFailure('UPSTREAM');
  }
  if (!res.ok) {
    let code: ApiError['code'] = 'INTERNAL';
    try {
      code = ((await res.json()) as ApiError).code ?? code;
    } catch {
      /* non-JSON error */
    }
    throw new ApiFailure(code);
  }
  return (await res.json()) as T;
}

/**
 * Cached + de-duplicated GET: identical searches share one network request, and
 * the caller's signal only stops *waiting* — not other callers' shared request.
 */
function cachedGet<T>(url: string, signal?: AbortSignal): Promise<T> {
  const hit = responseCache.get(url);
  if (hit && Date.now() - hit.at < CLIENT_TTL) return Promise.resolve(hit.data as T);

  let shared = inflight.get(url) as Promise<T> | undefined;
  if (!shared) {
    shared = request<T>(url, { headers: { Accept: 'application/json' } }, 15_000)
      .then((data) => {
        responseCache.set(url, { at: Date.now(), data });
        return data;
      })
      .finally(() => inflight.delete(url));
    inflight.set(url, shared);
  }
  if (!signal) return shared;
  const p = shared;
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new ApiFailure('ABORTED'));
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort, { once: true });
    p.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

export interface ExploreParams {
  q: string;
  checkIn: string;
  checkOut: string;
}

export function explore({ q, checkIn, checkOut }: ExploreParams, lang: Lang, page: string | null, signal?: AbortSignal) {
  const qs = new URLSearchParams({ q, lang, checkIn, checkOut });
  if (page) qs.set('page', page);
  return cachedGet<ExploreResponse>(`/api/explore?${qs}`, signal);
}

export function fetchRecommendations(body: RecommendRequest, signal?: AbortSignal): Promise<RecommendResponse> {
  return request<RecommendResponse>(
    '/api/recommend',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    20_000,
    signal,
  );
}
