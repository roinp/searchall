/** Helpers shared by the SerpApi clients (stays.ts, maps.ts). */

export class UpstreamError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
    this.name = 'UpstreamError';
  }
}

/**
 * Google image CDN URLs accept size/format params after `=`.
 * Request a card-sized WebP (`-rw`) instead of the default JPEG.
 */
export function optimizeImage(url: string | undefined): string | null {
  if (!url || !url.startsWith('https://')) return null;
  if (/googleusercontent\.com\//.test(url) && /=[^/=]*$/.test(url)) {
    return url.replace(/=[^/=]*$/, '=w640-h480-k-no-rw');
  }
  return url;
}

/**
 * Value for money: Bayesian-smoothed rating (so 5.0 from 2 reviews doesn't beat
 * 4.7 from 2,000). Ratings cluster in 3.5–5, so quality is measured above a 3.0
 * floor and squared; dividing by √price keeps cheap-but-mediocre places from
 * always winning while still rewarding lower prices.
 */
export function valueScore(price: number, rating: number | null, reviews: number | null, stars: number | null): number {
  const PRIOR = 3.8;
  const PRIOR_WEIGHT = 25;
  const n = reviews ?? 0;
  const q = rating === null ? PRIOR - 0.3 : (rating * n + PRIOR * PRIOR_WEIGHT) / (n + PRIOR_WEIGHT);
  const quality = q + (stars ? stars * 0.04 : 0);
  const lift = Math.max(quality - 3, 0.2);
  return Math.round(((lift * lift) / Math.sqrt(price)) * 10000) / 10000;
}
