import type { PlaceResult, StayResult } from '../../shared/types.js';
import { valueScore } from './serpapi.js';

/**
 * DEMO MODE ONLY — used when SERPAPI_KEY is not configured.
 * Fictional sample data, clearly labelled in the UI, with no links or phone
 * numbers of real businesses. Never mixed with real results.
 */
export function demoStays(maxPrice: number | null): StayResult[] {
  const sample: Array<[string, number, number, number, string[]]> = [
    ['Demo Sea View Apartment', 90, 4.8, 120, ['Entire apartment', 'Sleeps 4']],
    ['Demo Old Town Studio', 60, 4.6, 85, ['Entire apartment', 'Sleeps 2']],
    ['Demo Boutique Hotel', 150, 4.7, 640, ['Hotel room']],
    ['Demo Family Flat', 120, 4.5, 40, ['Entire apartment', '2 bedrooms']],
  ];
  return sample
    .filter(([, price]) => maxPrice === null || price <= maxPrice)
    .map(([name, price, rating, reviews, essentials], i) => ({
      id: `demo-stay-${i}`,
      name,
      type: 'rental' as const,
      pricePerNight: price,
      totalPrice: null,
      rating,
      reviews,
      stars: null,
      image: null,
      essentials,
      amenities: [],
      sources: [],
      freeCancellation: false,
      bookingUrl: null,
      googleUrl: null,
      directionsUrl: null,
      score: valueScore(price, rating, reviews, null),
    }));
}

export function demoPlaces(): PlaceResult[] {
  const sample: Array<[string, string, number, number]> = [
    ['Demo Wine Cellar', 'Winery', 4.8, 640],
    ['Demo Old Town Walking Tour', 'Tour operator', 4.9, 312],
    ['Demo Khinkali House', 'Georgian restaurant', 4.5, 2210],
    ['Demo Car Rental', 'Car rental agency', 4.7, 188],
  ];
  return sample.map(([name, category, rating, reviews], i) => ({
    id: `demo-place-${i}`,
    name,
    category,
    rating,
    reviews,
    priceLevel: null,
    address: null,
    image: null,
    mapsUrl: '',
    directionsUrl: null,
    website: null,
    phone: null,
    phoneIntl: null,
    whatsapp: null,
    openState: null,
    isOpen: null,
    amenities: [],
    description: null,
    score: rating,
  }));
}
