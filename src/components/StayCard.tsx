import { memo, useState } from 'react';
import type { StayResult } from '../../shared/types';
import type { Strings } from '../i18n';
import { CARD, EXT, I, Icon, RankChip, RatingChip, RecBox, cardRing, num } from './ui';

interface Props {
  stay: StayResult;
  nights: number;
  rec: string | undefined;
  recPending: boolean;
  t: Strings;
  index: number;
  /** Label of the #1 badge ("top pick" or "cheapest"). */
  topLabel: string;
}

function StayCardBase({ stay, nights, rec, recPending, t, index, topLabel }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = stay.image && !imgFailed;
  const total = stay.totalPrice ?? (nights > 1 ? stay.pricePerNight * nights : null);

  return (
    <article className={`${CARD} ${cardRing(index)}`} style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
      <a
        href={stay.bookingUrl ?? undefined}
        {...(stay.bookingUrl ? EXT : {})}
        tabIndex={-1}
        className="relative block aspect-[4/3] overflow-hidden bg-gradient-to-br from-indigo-500/40 via-violet-500/30 to-blue-500/40"
      >
        {showImg && (
          <img
            src={stay.image!}
            alt=""
            width={640}
            height={480}
            loading={index < 3 ? 'eager' : 'lazy'}
            fetchPriority={index < 2 ? 'high' : 'low'}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <RankChip index={index} label={topLabel} />
            {stay.rating !== null && <RatingChip rating={stay.rating} reviews={stay.reviews} />}
          </div>
          {stay.freeCancellation && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-1 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-300/40 backdrop-blur-md">
              <Icon d={I.check} className="h-3.5 w-3.5" />
              {t.freeCancel}
            </span>
          )}
        </div>

        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
          <h3 className="line-clamp-2 text-xl font-bold leading-tight text-white drop-shadow-sm">{stay.name}</h3>
          <div className="shrink-0 rounded-2xl bg-navy-900/95 px-3 py-1.5 text-right shadow-lg">
            <div className="text-lg font-extrabold leading-none text-gradient">{num.format(stay.pricePerNight)} ₾</div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-400">/ {t.perNight}</div>
          </div>
        </div>
      </a>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {total !== null && (
            <span className="rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-2.5 py-1 text-xs font-bold text-white">
              {t.total(num.format(total))} · {t.nights(nights)}
            </span>
          )}
          {stay.stars && <span className="rounded-full bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-300">{'★'.repeat(stay.stars)}</span>}
          {stay.essentials.slice(0, 2).map((e) => (
            <span key={e} className="rounded-full bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200">
              {e}
            </span>
          ))}
        </div>

        {stay.sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <Icon d={I.tag} className="h-3.5 w-3.5 text-indigo-300" />
            <span>{t.via}:</span>
            {stay.sources.map((s) => (
              <span key={s.name} className="font-semibold text-slate-100">
                {s.name}
                {s.price !== null && <span className="font-normal text-slate-400"> {num.format(s.price)} ₾</span>}
              </span>
            ))}
          </div>
        )}

        {stay.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {stay.amenities.slice(0, 3).map((a) => (
              <span key={a} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                {a}
              </span>
            ))}
          </div>
        )}

        <RecBox rec={rec} pending={recPending} />

        <div className="mt-auto grid gap-2 pt-1">
          {stay.bookingUrl && (
            <a
              href={stay.bookingUrl}
              {...EXT}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Icon d={I.calendar} />
              {t.book} · {num.format(stay.pricePerNight)} ₾
            </a>
          )}
          <div className="flex gap-2">
            {stay.googleUrl && stay.googleUrl !== stay.bookingUrl && (
              <a
                href={stay.googleUrl}
                {...EXT}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-semibold text-white transition hover:bg-white/15 active:scale-[0.98]"
              >
                <Icon d={I.tag} />
                {t.compare}
              </a>
            )}
            {stay.directionsUrl && (
              <a
                href={stay.directionsUrl}
                {...EXT}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-navy-900 text-sm font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-indigo-200 active:scale-[0.98]"
              >
                <Icon d={I.route} />
                {t.route}
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export const StayCard = memo(StayCardBase);
