/** Contract shared by the frontend and the serverless API. */

export type Lang = 'ka' | 'en';

/** What the 3-word query is about, detected on the server. */
export type Intent = 'stays' | 'cars' | 'places';

/** "cheap" → lowest price first; "luxury" → best rated first; null → best value. */
export type SortMode = 'cheap' | 'luxury' | null;

/** An apartment / hotel that has a price — i.e. is bookable — for the chosen dates. */
export interface StayResult {
  id: string;
  name: string;
  /** "vacation rental" (apartments, houses) or "hotel". */
  type: 'rental' | 'hotel';
  pricePerNight: number;
  /** Price for the whole stay, when the provider gives it. */
  totalPrice: number | null;
  rating: number | null;
  reviews: number | null;
  stars: number | null;
  image: string | null;
  /** e.g. ["Entire apartment", "Sleeps 4", "2 bedrooms"] as the provider lists them. */
  essentials: string[];
  amenities: string[];
  /** Booking sites offering it for these dates, with their nightly price. */
  sources: { name: string; price: number | null; freeCancellation: boolean }[];
  freeCancellation: boolean;
  /** Provider's booking link; else the Google Hotels page (all offers incl. Booking.com). */
  bookingUrl: string | null;
  googleUrl: string | null;
  directionsUrl: string | null;
  score: number;
}

/** A real place from Google Maps (tours, restaurants, rentals, sights, …). */
export interface PlaceResult {
  id: string;
  name: string;
  category: string | null;
  rating: number | null;
  reviews: number | null;
  priceLevel: string | null;
  address: string | null;
  image: string | null;
  mapsUrl: string;
  directionsUrl: string | null;
  website: string | null;
  phone: string | null;
  phoneIntl: string | null;
  /** Set only for Georgian mobile numbers (+995 5XX…), the ones commonly on WhatsApp. */
  whatsapp: string | null;
  openState: string | null;
  isOpen: boolean | null;
  amenities: string[];
  description: string | null;
  score: number;
}

export interface ExploreResponse {
  demo: boolean;
  query: string;
  intent: Intent;
  /** Detected place (Georgian name), if any. */
  location: string | null;
  /** A number in the query, read as max price in GEL (per night / per day). */
  maxPrice: number | null;
  sort: SortMode;
  checkIn: string | null;
  checkOut: string | null;
  stays: StayResult[];
  places: PlaceResult[];
  /** Total matches the provider reports (stays only). */
  total: number | null;
  /** Opaque token for the next page (each page costs one provider search). */
  nextPage: string | null;
}

/** Minimal facts sent to the recommendation endpoint. */
export interface ItemFacts {
  id: string;
  name: string;
  price: number | null;
  rating: number | null;
  reviews: number | null;
  stars: number | null;
  category: string | null;
  tags: string[];
}

export interface RecommendRequest {
  kind: 'hotels' | 'places';
  context: string;
  budget: number | null;
  lang: Lang;
  items: ItemFacts[];
}

export interface RecommendResponse {
  ai: boolean;
  recommendations: Record<string, string>;
}

export interface ApiError {
  error: string;
  code: 'BAD_INPUT' | 'RATE_LIMITED' | 'UPSTREAM' | 'TIMEOUT' | 'INTERNAL';
}

export const LIMITS = {
  minBudget: 20,
  maxBudget: 10000,
  maxLocationLength: 60,
  maxHotelsForAi: 20,
  maxQueryWords: 3,
  maxQueryLength: 60,
} as const;

/** Splits a free-text query into words (whitespace-separated). */
export function queryWords(q: string): string[] {
  return q.trim().split(/\s+/).filter(Boolean);
}
