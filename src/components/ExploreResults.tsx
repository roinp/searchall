import { memo } from 'react';
import { daysBetween } from '../../shared/dates';
import type { ExploreState } from '../hooks/useExplore';
import type { Strings } from '../i18n';
import { PlaceCard } from './PlaceCard';
import { StayCard } from './StayCard';
import { CardSkeleton } from './HotelSkeleton';

interface Props {
  state: ExploreState;
  t: Strings;
  onRetry: () => void;
  onLoadMore: () => void;
}

const GRID = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

function fmtDate(d: string) {
  return `${d.slice(8, 10)}.${d.slice(5, 7)}`;
}

function ExploreResultsBase({ state, t, onRetry, onLoadMore }: Props) {
  const { status, data, recs, errorCode, loadingMore, recsPending } = state;
  if (status === 'idle') return null;

  if (status === 'loading') {
    return (
      <section aria-busy="true" aria-live="polite" className={GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </section>
    );
  }

  if (status === 'error') {
    const msg = errorCode === 'RATE_LIMITED' ? t.errRate : errorCode === 'TIMEOUT' ? t.errTimeout : t.errGeneric;
    return (
      <div role="alert" className="mx-auto max-w-md animate-rise rounded-3xl border border-rose-400/30 bg-rose-500/10 p-6 text-center">
        <p className="text-rose-300">{msg}</p>
        <button onClick={onRetry} className="mt-4 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold shadow-sm hover:bg-rose-500/20">
          {t.retry}
        </button>
      </div>
    );
  }
  if (!data) return null;

  const isStays = data.intent === 'stays';
  const count = isStays ? data.stays.length : data.places.length;
  const nights = data.checkIn && data.checkOut ? daysBetween(data.checkIn, data.checkOut) : 1;
  const title = isStays ? t.intentStays : data.intent === 'cars' ? t.intentCars : t.intentPlaces;
  const topLabel = data.sort === 'cheap' ? t.cheapest : t.topPick;
  const chip = 'rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-slate-200 shadow-sm ring-1 ring-white/10';

  return (
    <section aria-live="polite">
      {data.demo && (
        <div role="note" className="mb-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-200">
          {t.demoBanner}
        </div>
      )}

      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {title}
            {data.location && <span className="text-gradient"> · {data.location}</span>}
          </h2>
          {count > 0 && <span className="text-sm font-semibold text-slate-400">{t.shown(count, data.total)}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {isStays && data.checkIn && data.checkOut && (
            <span className={chip}>
              {fmtDate(data.checkIn)} → {fmtDate(data.checkOut)} · {t.nights(nights)}
            </span>
          )}
          {data.maxPrice !== null && <span className={chip}>{t.upTo(data.maxPrice)}</span>}
          {data.sort && <span className={chip}>{data.sort === 'cheap' ? t.sortCheap : t.sortLuxury}</span>}
        </div>
        {(isStays || data.intent === 'cars') && (
          <p className="flex items-start gap-2 text-sm text-slate-400">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            {isStays ? t.availableNote : t.carsNote(data.maxPrice)}
          </p>
        )}
      </div>

      {count === 0 ? (
        <p className="mx-auto max-w-md animate-rise rounded-3xl border border-white/10 bg-white/5 p-6 text-center text-muted">{t.empty}</p>
      ) : (
        <div className={GRID}>
          {isStays
            ? data.stays.map((s, i) => <StayCard key={s.id} stay={s} nights={nights} rec={recs[s.id]} recPending={recsPending} t={t} index={i} topLabel={topLabel} />)
            : data.places.map((p, i) => <PlaceCard key={p.id} place={p} query={data.query} rec={recs[p.id]} recPending={recsPending} t={t} index={i} topLabel={topLabel} />)}
        </div>
      )}

      {data.nextPage && (
        <div className="mt-10 flex justify-center">
          <button
            onClick={onLoadMore}
            disabled={loadingMore}
            className="rounded-2xl bg-white/10 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/30 transition hover:bg-white/15 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
          >
            {loadingMore ? t.loadingMore : t.loadMore}
          </button>
        </div>
      )}
    </section>
  );
}

export const ExploreResults = memo(ExploreResultsBase);
