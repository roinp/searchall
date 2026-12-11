import type { ExploreResponse, PlaceResult, SortMode, StayResult } from '../shared/types.js';
import { addDays, checkStay, isValidDate, tbilisiDate } from '../shared/dates.js';
import { TtlCache } from './_lib/cache.js';
import { clientIp, error, isTimeout, json } from './_lib/http.js';
import { rateLimit } from './_lib/rateLimit.js';
import { parseLang, parseQuery as validQuery } from './_lib/validate.js';
import { parseQuery } from './_lib/intent.js';
import { RENTAL_ONLY, searchPlaces } from './_lib/maps.js';
import { searchStays, type StaysPage } from './_lib/stays.js';
import { UpstreamError } from './_lib/serpapi.js';
import { demoPlaces, demoStays } from './_lib/demo.js';

export const config = { maxDuration: 25 };

const ADULTS = 2;
const MAPS_PAGE = 20;
/** Prices & availability move fast → 5 min. */
const cache = new TtlCache<ExploreResponse>(5 * 60_000);
/** Stays: "<hotelsToken|->~<rentalsToken|->". Places: "m<offset>". */
const PAGE_RE = /^(m\d{1,3}|[A-Za-z0-9_\-=]{1,600}~[A-Za-z0-9_\-=]{1,600})$/;

function sortStays(list: StayResult[], sort: SortMode): StayResult[] {
  const s = [...list];
  if (sort === 'cheap') return s.sort((a, b) => a.pricePerNight - b.pricePerNight);
  if (sort === 'luxury') return s.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviews ?? 0) - (a.reviews ?? 0));
  return s.sort((a, b) => b.score - a.score);
}

/** "$" < "$$" < "$$$"; places without a price level go last when sorting cheap. */
function sortPlaces(list: PlaceResult[], sort: SortMode): PlaceResult[] {
  if (sort !== 'cheap') return list;
  const level = (p: PlaceResult) => (p.priceLevel && /^\$+$/.test(p.priceLevel) ? p.priceLevel.length : 9);
  return [...list].sort((a, b) => level(a) - level(b) || b.score - a.score);
}

/**
 * GET /api/explore?q=<free text>&lang=ka|en&checkIn=&checkOut=&page=
 *  • stays (apartments / hotels / "vacation") → Google Hotels for the dates (bookable offers only)
 *  • car rental → Google Maps, rental agencies only
 *  • anything else → Google Maps, Georgia only
 */
export async function GET(req: Request): Promise<Response> {
  const rl = rateLimit(`explore:${clientIp(req)}`, 20, 60_000);
  if (!rl.ok) {
    return error('RATE_LIMITED', 'Too many searches, please wait a moment.', 429, { 'Retry-After': String(rl.retryAfter) });
  }
  const url = new URL(req.url);
  const query = validQuery(url.searchParams.get('q'));
  const lang = parseLang(url.searchParams.get('lang'));
  if (!query) return error('BAD_INPUT', 'Invalid query.', 400);

  const page = url.searchParams.get('page');
  if (page && !PAGE_RE.test(page)) return error('BAD_INPUT', 'Invalid page.', 400);

  const checkIn = url.searchParams.get('checkIn') || tbilisiDate(0);
  const checkOut = url.searchParams.get('checkOut') || (isValidDate(checkIn) ? addDays(checkIn, 1) : '');
  if (checkStay(checkIn, checkOut)) return error('BAD_INPUT', 'Invalid dates.', 400);

  const parsed = parseQuery(query);
  const apiKey = process.env.SERPAPI_KEY;
  const demo = !apiKey;
  const datesKey = parsed.intent === 'stays' ? `${checkIn}|${checkOut}` : '';
  const key = `${demo ? 'demo' : 'live'}|${lang}|${query.toLowerCase()}|${datesKey}|${page ?? ''}`;

  try {
    const data = await cache.getOrLoad(key, async (): Promise<ExploreResponse> => {
      const base: ExploreResponse = {
        demo,
        query,
        intent: parsed.intent,
        location: parsed.place?.[lang === 'ka' ? 'ka' : 'en'] ?? null,
        maxPrice: parsed.maxPrice,
        sort: parsed.sort,
        checkIn: parsed.intent === 'stays' ? checkIn : null,
        checkOut: parsed.intent === 'stays' ? checkOut : null,
        stays: [],
        places: [],
        total: null,
        nextPage: null,
      };

      // ── Apartments / hotels ──
      if (parsed.intent === 'stays') {
        if (demo) return { ...base, stays: sortStays(demoStays(parsed.maxPrice), parsed.sort) };
        const where = parsed.place?.en ?? (parsed.rest.join(' ') || 'Georgia');
        const q = parsed.place ? where : `${where}, Georgia`;
        const [hotelTok, rentalTok] = page ? page.split('~').map((x) => (x === '-' ? null : x)) : [null, null];
        const wantHotels = parsed.stayType !== 'rental' && (!page || hotelTok !== null);
        const wantRentals = parsed.stayType !== 'hotel' && (!page || rentalTok !== null);
        const common = {
          apiKey: apiKey!,
          q,
          checkIn,
          checkOut,
          adults: ADULTS,
          maxPrice: parsed.maxPrice,
          lang,
          sortBy: parsed.sort === 'cheap' ? (3 as const) : parsed.sort === 'luxury' ? (8 as const) : undefined,
        };
        const empty: StaysPage = { stays: [], total: 0, nextPage: null };
        // Generic "vacation" → hotels and apartments in parallel (one provider search each).
        const [hotels, rentals] = await Promise.all([
          wantHotels ? searchStays({ ...common, vacationRentals: false, pageToken: hotelTok ?? null }) : empty,
          wantRentals ? searchStays({ ...common, vacationRentals: true, pageToken: rentalTok ?? null }) : empty,
        ]);
        const seen = new Set<string>();
        const stays = sortStays([...hotels.stays, ...rentals.stays], parsed.sort).filter((s) => !seen.has(s.id) && seen.add(s.id));
        const next = hotels.nextPage || rentals.nextPage ? `${hotels.nextPage ?? '-'}~${rentals.nextPage ?? '-'}` : null;
        const total = (hotels.total ?? 0) + (rentals.total ?? 0);
        return { ...base, stays, total: total || null, nextPage: next };
      }

      // ── Google Maps: car rental or anything else ──
      if (demo) return { ...base, places: demoPlaces() };
      const start = page ? Number(page.slice(1)) : 0;
      const focus = parsed.place ? { lat: parsed.place.lat, lng: parsed.place.lng, zoom: 12 } : null;
      let places: PlaceResult[];
      if (parsed.intent === 'cars') {
        places = await searchPlaces({
          apiKey: apiKey!,
          query: `car rental ${parsed.place?.en ?? 'Georgia'}`,
          lang,
          focus,
          keep: RENTAL_ONLY,
          start,
        });
      } else {
        // Send the meaningful words (fillers like "მინდა" removed) plus the place.
        const words = [...parsed.rest, ...(parsed.place ? [parsed.place[lang === 'ka' ? 'ka' : 'en']] : [])];
        places = await searchPlaces({
          apiKey: apiKey!,
          query: words.length ? words.join(' ') : query,
          lang,
          focus: focus && { ...focus, zoom: 11 },
          start,
        });
      }
      const more = places.length >= MAPS_PAGE - 2 && start < 100;
      return { ...base, places: sortPlaces(places, parsed.sort), nextPage: more ? `m${start + MAPS_PAGE}` : null };
    });

    return json(data, 200, { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=120' });
  } catch (err) {
    if (isTimeout(err)) return error('TIMEOUT', 'Search provider timed out.', 504);
    if (err instanceof UpstreamError) return error('UPSTREAM', err.message, err.status);
    console.error('explore failed', err);
    return error('INTERNAL', 'Search failed.', 500);
  }
}
