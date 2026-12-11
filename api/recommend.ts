import { LIMITS, type ItemFacts, type RecommendResponse } from '../shared/types.js';
import { TtlCache } from './_lib/cache.js';
import { clientIp, error, isSameOrigin, json } from './_lib/http.js';
import { rateLimit } from './_lib/rateLimit.js';
import { cleanNumber, cleanText, parseBudget, parseLang, parseLocation, parseQuery } from './_lib/validate.js';
import { aiRecommendations, ruleRecommendations, type RecommendInput } from './_lib/recommend.js';

export const config = { maxDuration: 20 };

const cache = new TtlCache<RecommendResponse>(30 * 60_000);
const MAX_BODY_BYTES = 16_000;

function parseItems(raw: unknown): ItemFacts[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: ItemFacts[] = [];
  for (const h of raw.slice(0, LIMITS.maxHotelsForAi)) {
    if (!h || typeof h !== 'object') return null;
    const o = h as Record<string, unknown>;
    const id = cleanText(o.id, 160);
    const name = cleanText(o.name, 120);
    if (!id || !name) return null;
    out.push({
      id,
      name,
      price: cleanNumber(o.price, 1, LIMITS.maxBudget),
      rating: cleanNumber(o.rating, 0, 5),
      reviews: cleanNumber(o.reviews, 0, 10_000_000),
      stars: cleanNumber(o.stars, 1, 5),
      category: cleanText(o.category, 60) || null,
      tags: Array.isArray(o.tags) ? o.tags.slice(0, 6).map((a) => cleanText(a, 40)).filter(Boolean) : [],
    });
  }
  return out;
}

export async function POST(req: Request): Promise<Response> {
  if (!isSameOrigin(req)) return error('BAD_INPUT', 'Forbidden origin.', 403);
  const rl = rateLimit(`ai:${clientIp(req)}`, 10, 60_000);
  if (!rl.ok) {
    return error('RATE_LIMITED', 'Too many requests.', 429, { 'Retry-After': String(rl.retryAfter) });
  }

  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return error('BAD_INPUT', 'Payload too large.', 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return error('BAD_INPUT', 'Invalid JSON.', 400);
  }

  const kind = body.kind === 'places' ? 'places' : body.kind === 'hotels' ? 'hotels' : null;
  const rawContext = typeof body.context === 'string' ? body.context : null;
  const context = parseQuery(rawContext) ?? parseLocation(rawContext);
  const budget = kind === 'hotels' && typeof body.budget === 'number' ? parseBudget(body.budget) : null;
  const items = parseItems(body.items);
  if (!kind || !context || !items) {
    return error('BAD_INPUT', 'Invalid request.', 400);
  }

  const input: RecommendInput = { kind, context, budget, lang: parseLang(body.lang), items };
  const key = `${kind}|${input.lang}|${context}|${budget}|${items.map((h) => `${h.id}:${h.price}`).join(',')}`;
  const apiKey = process.env.OPENAI_API_KEY;

  const result = await cache.getOrLoad(
    key,
    async () => {
      if (apiKey) {
        try {
          const ai = await aiRecommendations({ ...input, apiKey, model: process.env.OPENAI_MODEL || 'gpt-4o-mini' });
          // Fill any ids the model skipped with fact-only text.
          return { ai: true, recommendations: { ...ruleRecommendations(input), ...ai } };
        } catch (err) {
          console.error('AI recommendations failed, using fallback', err);
        }
      }
      return { ai: false, recommendations: ruleRecommendations(input) };
    },
    // Don't pin a fallback for 30 min when the AI was only briefly unavailable.
    (r) => r.ai || !apiKey,
  );

  return json(result, 200, { 'Cache-Control': 'no-store' });
}
