/** Date helpers shared by client and server. All dates are YYYY-MM-DD in Georgia's timezone. */

export const STAY_LIMITS = { maxNights: 30, maxDaysAhead: 365 } as const;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Today (+offset days) in Asia/Tbilisi. */
export function tbilisiDate(days = 0): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tbilisi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function toUtc(date: string): number {
  return Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
}

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

export function isValidDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  return new Date(toUtc(v)).toISOString().slice(0, 10) === v; // rejects 2026-02-31
}

/** Returns an error key, or null when the stay is valid. */
export function checkStay(checkIn: string, checkOut: string): 'format' | 'past' | 'order' | 'range' | null {
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) return 'format';
  const today = tbilisiDate(0);
  if (checkIn < today) return 'past';
  if (checkOut <= checkIn) return 'order';
  if (daysBetween(checkIn, checkOut) > STAY_LIMITS.maxNights) return 'range';
  if (daysBetween(today, checkIn) > STAY_LIMITS.maxDaysAhead) return 'range';
  return null;
}
