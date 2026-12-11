import type { ApiError } from '../../shared/types.js';

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
};

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...SECURITY_HEADERS, ...headers },
  });
}

export function error(
  code: ApiError['code'],
  message: string,
  status: number,
  headers: Record<string, string> = {},
): Response {
  const body: ApiError = { error: message, code };
  return json(body, status, { 'Cache-Control': 'no-store', ...headers });
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]!.trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}

/** fetch with a hard timeout; throws `TimeoutError` on expiry. */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit & { timeoutMs: number },
): Promise<Response> {
  const { timeoutMs, ...rest } = init;
  return fetch(url, { ...rest, signal: AbortSignal.timeout(timeoutMs) });
}

export function isTimeout(err: unknown): boolean {
  return err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
}

/** Rejects cross-site browser POSTs to protect the paid AI endpoint from embedding/abuse. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser or same-origin GET
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}
