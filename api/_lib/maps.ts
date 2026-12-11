import type { PlaceResult } from '../../shared/types.js';
import { fetchWithTimeout } from './http.js';
import { UpstreamError, optimizeImage } from './serpapi.js';

/** Subset of a SerpApi Google Maps `local_results[]` / `place_results` item. */
interface SerpPlace {
  title?: string;
  place_id?: string;
  data_id?: string;
  gps_coordinates?: { latitude?: number; longitude?: number };
  rating?: number;
  reviews?: number;
  price?: string;
  type?: string;
  address?: string;
  website?: string;
  phone?: string;
  thumbnail?: string;
  types?: string[];
  open_state?: string;
  amenities?: string[];
  description?: string;
}

interface SerpMapsResponse {
  error?: string;
  local_results?: SerpPlace[];
  place_results?: SerpPlace;
}

/** Georgia's bounding box — results outside it are dropped. */
const GEO = { minLat: 41.0, maxLat: 43.65, minLng: 39.95, maxLng: 46.75 };
/** Map viewport centred on Georgia, zoomed to cover the whole country. */
const GEORGIA_LL = '@42.15,43.5,8z';

function inGeorgia(p: SerpPlace): boolean {
  const lat = p.gps_coordinates?.latitude;
  const lng = p.gps_coordinates?.longitude;
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  return lat >= GEO.minLat && lat <= GEO.maxLat && lng >= GEO.minLng && lng <= GEO.maxLng;
}

/** Bayesian-smoothed rating: 4.8 from 900 reviews beats 5.0 from 3. */
function placeScore(rating: number | null, reviews: number | null): number {
  const PRIOR = 4.0;
  const W = 30;
  const n = reviews ?? 0;
  const r = rating ?? PRIOR - 0.5;
  return Math.round(((r * n + PRIOR * W) / (n + W)) * 1000) / 1000;
}

/**
 * Georgian numbers → E.164 digits. "577 35 74 74" → 995577357474,
 * "0422 22 22 99" → 99542222299, "+995 32 250 10 00" → 995322501000.
 */
export function parsePhone(raw: string | undefined): { intl: string; mobile: boolean } | null {
  if (!raw) return null;
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '995' + d.slice(1);
  else if (d.length === 9) d = '995' + d;
  if (!/^995\d{9}$/.test(d)) return null; // only well-formed Georgian numbers
  return { intl: d, mobile: d[3] === '5' };
}

/** Only show a price the user can read correctly: GEL amounts or a $-level. */
function cleanPrice(p: string | undefined): string | null {
  const v = p?.trim();
  if (!v) return null;
  if (/^[$₾]{1,4}$/.test(v)) return v;
  if (/₾|GEL|ლარ/i.test(v)) return v.replace(/GEL/i, '₾');
  return null; // e.g. "10 223 RUB" — wrong currency for this site
}

function openFlag(state: string | undefined): boolean | null {
  if (!state) return null;
  if (/^(ღიაა|open|24)/i.test(state)) return true;
  if (/^(დახურ|closed|temporarily)/i.test(state)) return false;
  return null;
}

/** Car rental agencies only — drops repair shops, car washes, parts stores, dealers. */
export const RENTAL_ONLY = (p: SerpPlace): boolean =>
  [p.type, ...(p.types ?? [])].some((t) => t && /გაქირავ|rent|rental|прокат|аренд/i.test(t));

export function normalizePlaces(items: SerpPlace[], keep: (p: SerpPlace) => boolean = () => true): PlaceResult[] {
  const seen = new Set<string>();
  const out: PlaceResult[] = [];
  for (const p of items) {
    const name = p.title?.trim();
    const id = p.place_id || p.data_id;
    if (!name || !id || seen.has(id) || !inGeorgia(p) || !keep(p)) continue;
    seen.add(id);
    const rating = typeof p.rating === 'number' && p.rating > 0 ? Math.round(Math.min(p.rating, 5) * 10) / 10 : null;
    const reviews = typeof p.reviews === 'number' ? p.reviews : null;
    const phone = parsePhone(p.phone);
    const lat = p.gps_coordinates!.latitude!;
    const lng = p.gps_coordinates!.longitude!;
    out.push({
      id,
      name,
      category: p.type?.trim() || null,
      rating,
      reviews,
      priceLevel: cleanPrice(p.price),
      address: p.address?.trim() || null,
      image: optimizeImage(p.thumbnail),
      mapsUrl: p.place_id
        ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(p.place_id)}`
        : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      directionsUrl:
        `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` +
        (p.place_id ? `&destination_place_id=${encodeURIComponent(p.place_id)}` : ''),
      website: p.website?.startsWith('http') ? p.website : null,
      phone: phone ? p.phone!.trim() : null,
      phoneIntl: phone?.intl ?? null,
      whatsapp: phone?.mobile ? phone.intl : null,
      openState: p.open_state?.trim() || null,
      isOpen: openFlag(p.open_state),
      amenities: (p.amenities ?? []).slice(0, 4),
      description: p.description?.trim().slice(0, 160) || null,
      score: placeScore(rating, reviews),
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

export async function searchPlaces(opts: {
  apiKey: string;
  query: string;
  lang: 'ka' | 'en';
  /** Focus the map on a place: { lat, lng, zoom }. Defaults to the whole country. */
  focus?: { lat: number; lng: number; zoom: number } | null;
  keep?: (p: SerpPlace) => boolean;
  /** Result offset for paging (0, 20, 40, …). */
  start?: number;
}): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    engine: 'google_maps',
    type: 'search',
    q: opts.query,
    ll: opts.focus ? `@${opts.focus.lat},${opts.focus.lng},${opts.focus.zoom}z` : GEORGIA_LL,
    gl: 'ge',
    hl: opts.lang,
    api_key: opts.apiKey,
  });
  if (opts.start) params.set('start', String(opts.start));
  const res = await fetchWithTimeout(`https://serpapi.com/search.json?${params}`, {
    timeoutMs: 9000,
    headers: { Accept: 'application/json' },
  });
  if (res.status === 401 || res.status === 403) throw new UpstreamError('Search provider rejected the API key', 502);
  if (res.status === 429) throw new UpstreamError('Search provider quota exceeded', 503);
  if (!res.ok) throw new UpstreamError(`Search provider error ${res.status}`, 502);

  const data = (await res.json()) as SerpMapsResponse;
  if (data.error && !data.local_results && !data.place_results) {
    if (/hasn't returned any results|no results/i.test(data.error)) return [];
    throw new UpstreamError('Search provider error', 502);
  }
  // An exact match comes back as a single `place_results` object.
  const items = data.local_results ?? (data.place_results ? [data.place_results] : []);
  return normalizePlaces(items, opts.keep);
}
