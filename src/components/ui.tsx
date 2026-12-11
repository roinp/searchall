/** Small shared building blocks for result cards. */

export const EXT = { target: '_blank', rel: 'noopener noreferrer nofollow' } as const;
export const num = new Intl.NumberFormat('ka-GE', { maximumFractionDigits: 0 });

export const I = {
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2',
  route: 'M3 11 22 2l-9 19-2-8-8-2Z',
  calendar: 'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z',
  check: 'M20 6 9 17l-5-5',
  tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5h.01',
};

export function Icon({ d, className = 'h-4 w-4' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41Z" />
    </svg>
  );
}

export function RatingChip({ rating, reviews }: { rating: number; reviews: number | null }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-amber-300" fill="currentColor" aria-hidden="true">
        <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5Z" />
      </svg>
      {rating.toFixed(1)}
      {reviews !== null && reviews > 0 && <span className="font-normal text-white/75">({num.format(reviews)})</span>}
    </span>
  );
}

export function RankChip({ index, label }: { index: number; label: string }) {
  if (index > 2) return null;
  return (
    <span className="whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 px-2.5 py-1 text-xs font-bold text-amber-950 shadow-lg shadow-amber-500/30">
      #{index + 1}
      {index === 0 && <> · {label}</>}
    </span>
  );
}

/** Short "why this one" line; a shimmer while it loads. */
export function RecBox({ rec, pending }: { rec: string | undefined; pending: boolean }) {
  if (!rec && !pending) return null;
  return (
    <div className="rounded-2xl bg-gradient-to-r from-indigo-500/40 via-violet-500/30 to-blue-500/40 p-px">
      <div className="min-h-[3.25rem] rounded-[15px] bg-gradient-to-br from-navy-800 to-navy-900 px-3.5 py-3 text-sm leading-relaxed text-slate-200">
        {rec ? (
          <p className="animate-rise">
            <span aria-hidden="true" className="mr-1.5 font-bold text-gradient">✦</span>
            {rec}
          </p>
        ) : (
          <div aria-hidden="true" className="space-y-2 py-0.5">
            <div className="skeleton h-3 w-11/12 rounded-full" />
            <div className="skeleton h-3 w-2/3 rounded-full" />
          </div>
        )}
      </div>
    </div>
  );
}

export const CARD =
  'group relative flex animate-rise flex-col overflow-hidden rounded-[28px] bg-navy-900 shadow-[0_10px_40px_-18px_rgba(15,23,42,0.25)] ring-1 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_80px_-24px_rgba(79,70,229,0.5)]';

export const cardRing = (index: number) => (index === 0 ? 'ring-2 ring-amber-300/80' : 'ring-white/10 hover:ring-indigo-400/40');
