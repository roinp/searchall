# აღმოაჩინე საქართველო — AI tourism search

A tourism search for **Georgia (the country)**. The user describes their plan in 1–3 words, picks dates, and the server works out what they mean:

| Query (examples) | Detected as | Source | What is shown |
|---|---|---|---|
| *ბათუმი ბინა ქირაობა*, *სასტუმრო მესტია 150* | stays (apartments / hotels) | Google Hotels via SerpApi (`vacation_rentals` for apartments), **for the chosen dates** | Only properties with an offer for those dates (= available), price per night and for the whole stay, booking sites (Booking.com etc.), free cancellation. 18 per page, with “Show more” (1 provider search per page). |
| *მანქანა 80 ბათუმი* | car rental | Google Maps via SerpApi, city-focused | **Rental agencies only** (repair shops, washes and parts stores are filtered out by category), phone, WhatsApp, website, hours. |
| *ღვინის ტური კახეთი*, *რაფტინგი* | places | Google Maps via SerpApi | Tours, restaurants, wineries, activities, only inside Georgia. |

A number in the query (e.g. *80*) is read as the maximum price in GEL. Place names are recognised with Georgian case endings (*ბათუმში* → ბათუმი). See `api/_lib/intent.ts`.

**Stack:** React 19 · Vite 6 · TypeScript · Tailwind CSS 4 · Vercel Serverless Functions. The only runtime dependencies are React and one self-hosted font.

---

## Quick start (local)

```bash
npm install
cp .env.example .env.local     # add keys, or leave empty for DEMO mode
npm run dev                    # http://localhost:5173 (frontend + /api in one process)
```

`npm run dev` serves the `/api/*` functions through a small Vite middleware. That means you don't need the Vercel CLI to develop. `vercel dev` also works if you prefer it.

| Variable          | Required | Without it                                                        |
| ----------------- | -------- | ----------------------------------------------------------------- |
| `SERPAPI_KEY`     | for real data | **DEMO mode**: fictional sample hotels with a banner on the page, and no booking links |
| `OPENAI_API_KEY`  | optional | Recommendations are written from rules that use only the listing's real data |
| `OPENAI_MODEL`    | optional | Defaults to `gpt-4o-mini`                                         |

## Deploy to Vercel

1. Push this repo to GitHub, GitLab or Bitbucket.
2. In Vercel, go to **Add New → Project** and import the repo. The settings come from `vercel.json`, so you don't need to change anything.
3. Under **Settings → Environment Variables**, add `SERPAPI_KEY` and `OPENAI_API_KEY` for Production and Preview.
4. Deploy. With the CLI: `npx vercel --prod`.

Never prefix the keys with `VITE_`. That prefix would put them in the browser bundle.

## Project structure

```
api/                      Vercel serverless functions (Web Request → Response)
  explore.ts              GET  /api/explore?q=<1-3 words>&lang=&checkIn=&checkOut=&page=
  recommend.ts            POST /api/recommend
  _lib/                   not deployed as routes (underscore prefix)
    intent.ts             query → stays / cars / places, place, max price
    stays.ts              SerpApi Google Hotels (dates, availability, pagination)
    maps.ts               SerpApi Google Maps client, Georgia bbox, rental-only filter, phones
    serpapi.ts            shared helpers (image optimisation, value score, errors), normalization, budget filter, Georgia bbox, value score
    recommend.ts          OpenAI call + fact-only fallback
    cache.ts              TTL cache + in-flight de-duplication
    rateLimit.ts          per-IP fixed-window limiter
    validate.ts           input validation / sanitization
    http.ts               JSON helpers, timeouts, origin check
    demo.ts               DEMO-mode sample data
shared/                   types + Georgian locations used by both client and server
src/
  components/             LocationInput, SearchForm, HotelCard, HotelSkeleton, Results
  hooks/useHotelSearch.ts search state, cancellation, async AI recommendations
  lib/api.ts              client fetch: timeout, abort, dedupe, 2-min cache
  i18n.ts                 Georgian (default) / English strings
```

## Rules for real data

- Hotels come only from SerpApi Google Hotels (`currency=GEL`, `gl=ge`, `max_price=budget`). The query is always scoped to `"<place>, Georgia"`.
- After the provider responds, the server filters again: a hotel with **no price or a price above the budget is dropped**. So is any result whose GPS coordinates fall outside Georgia's bounding box.
- Booking links are the provider's `link`. When there is none, the link is the Google Hotels page for the provider's `property_token`. The server never builds any other link.
- The AI receives only the listing's real data (price, rating, review count, star class, amenities). It is told not to add facts and to treat hotel names as data, not instructions. Its output is limited to the hotel IDs that were sent and to a maximum length.
- Hotel search defaults to tonight (Asia/Tbilisi time), 1 night, 2 adults. Dates are validated: no past dates, at most 30 nights, at most 365 days ahead.
- Place links are the Google Maps page (`place_id`) and the website the provider lists. Nothing else is generated.

## Performance

- The whole JS bundle is React plus the app code. There is no UI library, router, state library or SDK. Both OpenAI and SerpApi are called with plain `fetch`.
- Above the fold the page is only text and CSS gradients, with no images, so LCP is the `<h1>`. The font is self-hosted and split by `unicode-range`, with `font-display: swap`.
- Hotel images load lazily, with fixed dimensions to avoid layout shift. Google CDN thumbnails are rewritten to request a card-sized **WebP** image (`-rw`).
- Hotels appear as soon as the search returns. Recommendations load in a second request and fill in each card separately. Cards use `React.memo`, so a recommendation arriving re-renders only its own card.
- Caching:
  - CDN: `s-maxage=300, stale-while-revalidate=120` on `/api/search`.
  - Server: a 5-minute in-memory TTL, plus de-duplication of identical requests that are in progress at the same time.
  - Client: a 2-minute cache.
  - AI responses: cached for 30 minutes.
- Client requests: a new search cancels the one before it, and identical requests share one fetch. Timeouts are 15 s for search and 20 s for AI. The server's own timeouts are 9 s for SerpApi and 15 s for OpenAI.
- Static assets are served as `immutable` with content hashes.

## Security

- API keys are read only in `/api`, from `process.env`.
- Inputs are validated:
  - Location: Georgian or Latin script, at most 60 characters.
  - Budget: an integer from 20 to 10000.
  - AI payload: at most 16 KB and 20 hotels, with every field sanitized.
- Per-IP rate limits: search is limited to 20 requests a minute and AI to 10 a minute. The AI endpoint also rejects requests from other origins.
- Security headers in `vercel.json`: a strict CSP, HSTS, `X-Frame-Options: DENY`, `nosniff` and a Referrer-Policy.
- Errors are mapped to safe messages. Users never see upstream error details.

**Scaling note:** the rate limiter and caches are in memory for each instance. That is enough for launch, together with the CDN cache in front of them. For heavy traffic, add Vercel Firewall rate-limit rules or move `rateLimit.ts` and `cache.ts` to Upstash Redis. The call sites stay the same.
