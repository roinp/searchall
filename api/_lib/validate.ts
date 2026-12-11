import { LIMITS, queryWords, type Lang } from '../../shared/types.js';

/** Georgian (Mkhedruli), Latin letters, digits, spaces and a few separators. */
const LOCATION_RE = /^[Ⴀ-ჿᲐ-Ჿa-zA-Z0-9 .,'()\-]+$/;

export function parseLocation(raw: string | null): string | null {
  if (!raw) return null;
  const v = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (v.length < 2 || v.length > LIMITS.maxLocationLength) return null;
  if (!LOCATION_RE.test(v)) return null;
  return v;
}

/** Free-text tourism query: Georgian/Latin/Cyrillic letters, digits, basic punctuation. */
export function parseQuery(raw: string | null): string | null {
  if (!raw) return null;
  const v = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (v.length < 2 || v.length > LIMITS.maxQueryLength) return null;
  if (queryWords(v).length > LIMITS.maxQueryWords) return null;
  if (!/^[Ⴀ-ჿᲐ-ᲿЀ-ӿa-zA-Z0-9 .,'()&?!:;₾*\-]+$/.test(v)) return null;
  return v;
}

export function parseBudget(raw: string | number | null): number | null {
  if (raw === null || raw === '') return null;
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return null;
  const v = Math.floor(n);
  if (v < LIMITS.minBudget || v > LIMITS.maxBudget) return null;
  return v;
}

export function parseLang(raw: unknown): Lang {
  return raw === 'en' ? 'en' : 'ka';
}

export function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  // Strip control characters and anything that could look like prompt markup.
  return v.replace(/[\u0000-\u001F\u007F<>`{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function cleanNumber(v: unknown, min: number, max: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  if (v < min || v > max) return null;
  return v;
}
