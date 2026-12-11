import type { StayResult } from '../../shared/types.js';
import { fetchWithTimeout } from './http.js';
import { UpstreamError, optimizeImage, valueScore } from './serpapi.js';

/** Subset of a SerpApi Google Hotels `properties[]` item. */
interface SerpStay {
  type?: string;
  name?: string;
  link?: string;
  property_token?: string;
  gps_coordinates?: { latitude?: number; longitude?: number };
  rate_per_night?: { extracted_lowest?: number };
  total_rate?: { extracted_lowest?: number };
  overall_rating?: number;
  reviews?: number;
  extracted_hotel_class?: number;
  amenities?: string[];
  essential_info?: string[];
  images?: { thumbnail?: string; original_image?: string }[];
  prices?: {
    source?: string;
    rate_per_night?: { extracted_lowest?: number };
    free_cancellation?: boolean;
  }[];
}

interface SerpStaysResponse {
  error?: string;
  properties?: SerpStay[];
  search_information?: { total_results?: number };
  serpapi_pagination?: { next_page_token?: string };
}

const GEO = { minLat: 41.0, maxLat: 43.65, minLng: 39.95, maxLng: 46.75 };

function inGeorgia(p: SerpStay): boolean {
  const lat = p.gps_coordinates?.latitude;
  const lng = p.gps_coordinates?.longitude;
  if (typeof lat !== 'number' || typeof lng !== 'number') return true; // query is already scoped to Georgia
  return lat >= GEO.minLat && lat <= GEO.maxLat && lng >= GEO.minLng && lng <= GEO.maxLng;
}

function normalize(props: SerpStay[], maxPrice: number | null): StayResult[] {
  const out: StayResult[] = [];
  const seen = new Set<string>();
  for (const p of props) {
    const name = p.name?.trim();
    const price = p.rate_per_night?.extracted_lowest;
    // No price for these dates = not bookable → never shown. Above the user's price → never shown.
    if (!name || typeof price !== 'number' || !(price > 0)) continue;
    if (maxPrice !== null && price > maxPrice) continue;
    if (!inGeorgia(p)) continue;
    const id = p.property_token || name;
    if (seen.has(id)) continue;
    seen.add(id);

    const rating = typeof p.overall_rating === 'number' && p.overall_rating > 0 ? Math.round(Math.min(p.overall_rating, 5) * 10) / 10 : null;
    const reviews = typeof p.reviews === 'number' ? p.reviews : null;
    const stars = typeof p.extracted_hotel_class === 'number' ? p.extracted_hotel_class : null;
    const lat = p.gps_coordinates?.latitude;
    const lng = p.gps_coordinates?.longitude;
    const googleUrl = p.property_token
      ? `https://www.google.com/travel/hotels/entity/${encodeURIComponent(p.property_token)}`
      : null;
    const sources = (p.prices ?? [])
      .filter((s) => s.source)
      .slice(0, 4)
      .map((s) => ({
        name: s.source!.trim(),
        price: typeof s.rate_per_night?.extracted_lowest === 'number' ? Math.round(s.rate_per_night.extracted_lowest) : null,
        freeCancellation: s.free_cancellation === true,
      }));

    out.push({
      id,
      name,
      type: /vacation|rental/i.test(p.type ?? '') ? 'rental' : 'hotel',
      pricePerNight: Math.round(price),
      totalPrice: typeof p.total_rate?.extracted_lowest === 'number' ? Math.round(p.total_rate.extracted_lowest) : null,
      rating,
      reviews,
      stars,
      image: optimizeImage(p.images?.[0]?.thumbnail ?? p.images?.[0]?.original_image),
      essentials: (p.essential_info ?? []).slice(0, 4),
      amenities: (p.amenities ?? []).slice(0, 4),
      sources,
      freeCancellation: sources.some((s) => s.freeCancellation),
      bookingUrl: p.link?.startsWith('http') ? p.link : googleUrl,
      googleUrl,
      directionsUrl:
        typeof lat === 'number' && typeof lng === 'number'
          ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
          : null,
      score: valueScore(price, rating, reviews, stars),
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

export interface StaysPage {
  stays: StayResult[];
  total: number | null;
  nextPage: string | null;
}

/**
 * Google Hotels (via SerpApi) for exact dates. It only returns properties with
 * offers for those dates from its partners (incl. Booking.com), so every result
 * is available. `vacationRentals` switches to apartments / houses.
 */
export async function searchStays(opts: {
  apiKey: string;
  q: string;
  vacationRentals: boolean;
  checkIn: string;
  checkOut: string;
  adults: number;
  maxPrice: number | null;
  lang: 'ka' | 'en';
  pageToken: string | null;
  /** Google Hotels sort: 3 = lowest price, 8 = highest rating. */
  sortBy?: 3 | 8;
}): Promise<StaysPage> {
  const params = new URLSearchParams({
    engine: 'google_hotels',
    q: opts.q,
    check_in_date: opts.checkIn,
    check_out_date: opts.checkOut,
    adults: String(opts.adults),
    currency: 'GEL',
    gl: 'ge',
    hl: opts.lang,
    api_key: opts.apiKey,
  });
  if (opts.vacationRentals) params.set('vacation_rentals', 'true');
  if (opts.maxPrice !== null) params.set('max_price', String(opts.maxPrice));
  if (opts.pageToken) params.set('next_page_token', opts.pageToken);
  if (opts.sortBy) params.set('sort_by', String(opts.sortBy));

  const res = await fetchWithTimeout(`https://serpapi.com/search.json?${params}`, {
    timeoutMs: 12000,
    headers: { Accept: 'application/json' },
  });
  if (res.status === 401 || res.status === 403) throw new UpstreamError('Provider rejected the API key', 502);
  if (res.status === 429) throw new UpstreamError('Provider quota exceeded', 503);
  if (!res.ok) throw new UpstreamError(`Provider error ${res.status}`, 502);

  const data = (await res.json()) as SerpStaysResponse;
  if (data.error && !data.properties) {
    if (/hasn't returned any results|no results/i.test(data.error)) return { stays: [], total: 0, nextPage: null };
    throw new UpstreamError('Provider error', 502);
  }
  return {
    stays: normalize(data.properties ?? [], opts.maxPrice),
    total: data.search_information?.total_results ?? null,
    nextPage: data.serpapi_pagination?.next_page_token ?? null,
  };
}
