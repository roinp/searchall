import { memo, useState } from 'react';
import type { PlaceResult } from '../../shared/types';
import type { Strings } from '../i18n';
import { CARD, EXT, I, Icon, RankChip, RatingChip, RecBox, WhatsAppIcon, cardRing } from './ui';

interface Props {
  place: PlaceResult;
  query: string;
  rec: string | undefined;
  recPending: boolean;
  t: Strings;
  index: number;
  /** Label of the #1 badge ("top pick" or "cheapest"). */
  topLabel: string;
}

const LODGING = /სასტუმრ|ჰოსტელ|გესთ|apart|hotel|hostel|guest|resort|lodge|inn|villa|cottage/i;

function PlaceCardBase({ place, query, rec, recPending, t, index, topLabel }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = place.image && !imgFailed;
  const isLodging = LODGING.test(`${place.category ?? ''} ${place.name}`);
  const primaryHref = place.website || place.mapsUrl || null;
  const wa = place.whatsapp
    ? `https://wa.me/${place.whatsapp}?text=${encodeURIComponent(t.waMessage(place.name, query))}`
    : null;

  return (
    <article className={`${CARD} ${cardRing(index)}`} style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
      <a
        href={primaryHref ?? undefined}
        {...(primaryHref ? EXT : {})}
        tabIndex={-1}
        className="relative block aspect-[4/3] overflow-hidden bg-gradient-to-br from-indigo-500/40 via-violet-500/30 to-blue-500/40"
      >
        {showImg && (
          <img
            src={place.image!}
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
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <RankChip index={index} label={topLabel} />
            {place.rating !== null && <RatingChip rating={place.rating} reviews={place.reviews} />}
          </div>
          {place.isOpen !== null && (
            <span
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 backdrop-blur-md ${
                place.isOpen ? 'bg-emerald-500/20 text-emerald-50 ring-emerald-300/40' : 'bg-navy-950/50 text-white/80 ring-white/20'
              }`}
            >
              <span className="relative flex h-2 w-2">
                {place.isOpen && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${place.isOpen ? 'bg-emerald-400' : 'bg-slate-500'}`} />
              </span>
              {place.isOpen ? t.open : t.closed}
            </span>
          )}
        </div>

        <div className="absolute inset-x-4 bottom-4">
          {place.category && (
            <div className="mb-1 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-200">{place.category}</div>
          )}
          <h3 className="line-clamp-2 text-xl font-bold leading-tight text-white drop-shadow-sm">{place.name}</h3>
        </div>
      </a>

      <div className="flex flex-1 flex-col gap-3 p-5">
        {(place.priceLevel || place.amenities.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {place.priceLevel && (
              <span className="rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-2.5 py-1 text-xs font-bold text-white">
                {place.priceLevel}
              </span>
            )}
            {place.amenities.slice(0, 3).map((a) => (
              <span key={a} className="rounded-full bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300">
                {a}
              </span>
            ))}
          </div>
        )}

        <div className="space-y-1.5 text-sm text-slate-300">
          {place.address && (
            <p className="flex items-start gap-2">
              <Icon d={I.pin} className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
              <span className="line-clamp-1">{place.address}</span>
            </p>
          )}
          {place.openState && (
            <p className="flex items-start gap-2">
              <Icon d={I.clock} className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
              <span className="line-clamp-1">{place.openState}</span>
            </p>
          )}
          {place.phone && place.phoneIntl && (
            <a href={`tel:+${place.phoneIntl}`} className="flex w-fit items-center gap-2 font-semibold text-white hover:text-indigo-200">
              <Icon d={I.phone} className="h-4 w-4 shrink-0 text-indigo-300" />
              <span className="tabular-nums">{place.phone}</span>
            </a>
          )}
        </div>

        <RecBox rec={rec} pending={recPending} />

        <div className="mt-auto grid gap-2 pt-1">
          {(wa || place.phoneIntl) && (
            <div className={`grid gap-2 ${wa && place.phoneIntl ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {wa && (
                <a
                  href={wa}
                  {...EXT}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#1FAF55] text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-[#189a4a] active:scale-[0.98]"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  {t.whatsapp}
                </a>
              )}
              {place.phoneIntl && (
                <a
                  href={`tel:+${place.phoneIntl}`}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-bold text-white shadow-lg shadow-black/30 transition hover:bg-white/15 active:scale-[0.98]"
                >
                  <Icon d={I.phone} />
                  {t.call}
                </a>
              )}
            </div>
          )}
          <div className="flex gap-2">
            {place.website && (
              <a
                href={place.website}
                {...EXT}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 active:scale-[0.98]"
              >
                <Icon d={isLodging ? I.calendar : I.globe} />
                {isLodging ? t.book : t.website}
              </a>
            )}
            {place.directionsUrl && (
              <a
                href={place.directionsUrl}
                {...EXT}
                className={`flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-navy-900 text-sm font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-indigo-200 active:scale-[0.98] ${
                  place.website ? 'px-4' : 'flex-1'
                }`}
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

export const PlaceCard = memo(PlaceCardBase);
