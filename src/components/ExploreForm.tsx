import { memo, useEffect, useRef, useState } from 'react';
import { LIMITS } from '../../shared/types';
import { STAY_LIMITS, addDays, checkStay, daysBetween, isValidDate, tbilisiDate } from '../../shared/dates';
import type { ExploreParams } from '../lib/api';
import type { Strings } from '../i18n';

interface Props {
  t: Strings;
  loading: boolean;
  initial: ExploreParams;
  onSearch: (p: ExploreParams) => void;
  onClear: () => void;
}

/** Keeps at most 3 words (a trailing space is kept so the next word can be typed). */
function limitWords(v: string): string {
  const words = v.replace(/^\s+/, '').split(/\s+/);
  if (words.filter(Boolean).length <= LIMITS.maxQueryWords && words.length <= LIMITS.maxQueryWords) return v.slice(0, LIMITS.maxQueryLength);
  return words.slice(0, LIMITS.maxQueryWords).join(' ').slice(0, LIMITS.maxQueryLength);
}

const DATE_INPUT =
  'h-12 w-full min-w-0 rounded-2xl border border-white/10 bg-navy-950/60 px-2.5 text-[13px] sm:px-3 sm:text-sm font-medium text-slate-100 outline-none transition focus:border-indigo-400/70 focus:ring-4 focus:ring-indigo-500/25 sm:px-4';

function ExploreFormBase({ t, loading, initial, onSearch, onClear }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initial.q);
  // Dates are filled after mount: the HTML is prerendered at build time, so
  // "today" must come from the visitor's clock, not the build machine's.
  const [today, setToday] = useState('');
  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);
  const [touched, setTouched] = useState(false);
  /** Dates are optional: hidden until the visitor ticks the box (default: tonight, 1 night). */
  const [withDates, setWithDates] = useState(false);

  useEffect(() => {
    const now = tbilisiDate(0);
    setToday(now);
    setCheckIn((v) => (isValidDate(v) && v >= now ? v : now));
    setCheckOut((v) => (isValidDate(v) && v > now ? v : addDays(now, 1)));
  }, []);

  const queryErr = query.trim().length < 2;
  const datesErr = withDates && Boolean(today) && checkStay(checkIn, checkOut) !== null;
  const nights = !datesErr && isValidDate(checkIn) && isValidDate(checkOut) ? daysBetween(checkIn, checkOut) : 1;

  const onCheckIn = (v: string) => {
    setCheckIn(v);
    if (isValidDate(v) && (!isValidDate(checkOut) || checkOut <= v)) setCheckOut(addDays(v, 1));
  };

  const run = (q: string) => {
    setTouched(true);
    const v = q.replace(/\s+/g, ' ').trim();
    if (v.length < 2 || datesErr || loading) return;
    onSearch(withDates ? { q: v, checkIn, checkOut } : { q: v, checkIn: '', checkOut: '' });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(query);
      }}
      noValidate
      className="mx-auto w-full max-w-2xl"
    >
      <div className="rounded-[28px] bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 p-[1.5px] shadow-[0_20px_60px_-20px_rgba(79,70,229,0.55)]">
        <div className="rounded-[27px] bg-navy-900/95 p-2 backdrop-blur-xl">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="q" className="sr-only">
              {t.queryLabel}
            </label>
            <div className="relative min-w-0 flex-1">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-indigo-300" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="6.5" />
                <path d="m20 20-4.2-4.2" />
              </svg>
              <input
                ref={inputRef}
                id="q"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                spellCheck={false}
                maxLength={LIMITS.maxQueryLength}
                placeholder={t.queryPh}
                value={query}
                aria-invalid={(touched && queryErr) || undefined}
                onChange={(e) => setQuery(limitWords(e.target.value))}
                className="h-14 w-full min-w-0 rounded-[22px] bg-transparent pl-12 pr-12 text-base sm:text-lg [&::-webkit-search-cancel-button]:appearance-none outline-none placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setTouched(false);
                    onClear();
                    inputRef.current?.focus();
                  }}
                  aria-label={t.clear}
                  title={t.clear}
                  className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white active:scale-95"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-[22px] bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-7 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} fill="currentColor">
                {loading ? (
                  <path d="M12 3a9 9 0 1 0 9 9h-2.5A6.5 6.5 0 1 1 12 5.5V3Z" />
                ) : (
                  <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2Zm6 12 1 2.8 2.8 1-2.8 1L18 21.6l-1-2.8-2.8-1 2.8-1L18 14Z" />
                )}
              </svg>
              {loading ? t.searching : t.search}
            </button>
          </div>

          {/* Dates — used for apartments & hotels (availability and price per night). */}
          {withDates && (
            <div className="mt-2 grid animate-rise grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_1fr_auto] border-t border-white/10 px-1 pt-2">
              <label className="min-w-0">
                <span className="mb-1 block px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t.checkIn}</span>
                <input
                  type="date"
                  value={checkIn}
                  min={today || undefined}
                  max={today ? addDays(today, STAY_LIMITS.maxDaysAhead) : undefined}
                  onChange={(e) => onCheckIn(e.target.value)}
                  className={DATE_INPUT}
                />
              </label>
              <label className="min-w-0">
                <span className="mb-1 block px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t.checkOut}
                  <span className="text-indigo-300 normal-case sm:hidden"> · {t.nights(nights)}</span>
                </span>
                <input
                  type="date"
                  value={checkOut}
                  min={isValidDate(checkIn) ? addDays(checkIn, 1) : undefined}
                  max={isValidDate(checkIn) ? addDays(checkIn, STAY_LIMITS.maxNights) : undefined}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className={DATE_INPUT}
                />
              </label>
              <div className="hidden h-12 items-center rounded-2xl bg-indigo-500/15 sm:flex px-3 text-sm font-bold text-indigo-200 tabular-nums">
                {t.nights(nights)}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <label className="group inline-flex cursor-pointer select-none items-center gap-2.5 rounded-full px-3 py-1.5 text-sm text-slate-400 transition hover:text-slate-200">
          <input
            type="checkbox"
            checked={withDates}
            onChange={(e) => setWithDates(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center rounded-md border border-white/20 bg-white/5 transition peer-checked:border-transparent peer-checked:bg-gradient-to-br peer-checked:from-blue-500 peer-checked:to-violet-500 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400 [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
          {t.pickDates}
        </label>
      </div>

      {touched && (queryErr || datesErr) && (
        <p role="alert" className="mt-2 text-center text-sm text-rose-400">
          {queryErr ? t.errQuery : t.errDates}
        </p>
      )}
    </form>
  );
}

export const ExploreForm = memo(ExploreFormBase);
