import { useCallback, useEffect, useRef, useState } from 'react';
import { LIMITS, type ExploreResponse, type ItemFacts, type Lang } from '../../shared/types';
import { ApiFailure, explore, fetchRecommendations, type ExploreParams } from '../lib/api';

export type Status = 'idle' | 'loading' | 'done' | 'error';

export interface ExploreState {
  status: Status;
  /** Accumulated result (pages appended by loadMore). */
  data: ExploreResponse | null;
  errorCode: string | null;
  recs: Record<string, string>;
  loadingMore: boolean;
  recsPending: boolean;
}

const INITIAL: ExploreState = { status: 'idle', data: null, errorCode: null, recs: {}, loadingMore: false, recsPending: false };

function factsFor(data: ExploreResponse, skip: Record<string, string>): ItemFacts[] {
  const stays = data.stays.map((s) => ({
    id: s.id,
    name: s.name,
    price: s.pricePerNight,
    rating: s.rating,
    reviews: s.reviews,
    stars: s.stars,
    category: s.type,
    tags: [...s.essentials, ...s.amenities].slice(0, 6),
  }));
  const places = data.places.map((p) => ({
    id: p.id,
    name: p.name,
    price: null,
    rating: p.rating,
    reviews: p.reviews,
    stars: null,
    category: p.category,
    tags: [...(p.priceLevel ? [p.priceLevel] : []), ...p.amenities],
  }));
  return [...stays, ...places].filter((i) => !skip[i.id]).slice(0, LIMITS.maxHotelsForAi);
}

export function useExplore(lang: Lang) {
  const [state, setState] = useState<ExploreState>(INITIAL);
  const params = useRef<ExploreParams | null>(null);
  const searchCtl = useRef<AbortController | null>(null);
  const recCtl = useRef<AbortController | null>(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  const search = useCallback(async (p: ExploreParams) => {
    searchCtl.current?.abort();
    recCtl.current?.abort();
    const ctl = new AbortController();
    searchCtl.current = ctl;
    params.current = p;
    setState((s) => ({ ...s, status: 'loading', errorCode: null, loadingMore: false }));
    try {
      const data = await explore(p, langRef.current, null, ctl.signal);
      if (ctl.signal.aborted) return;
      setState({ status: 'done', data, errorCode: null, recs: {}, loadingMore: false, recsPending: false });
    } catch (err) {
      if (err instanceof ApiFailure && err.code === 'ABORTED') return;
      setState({ ...INITIAL, status: 'error', errorCode: err instanceof ApiFailure ? err.code : 'INTERNAL' });
    }
  }, []);

  /** Next page from the provider (each page = one provider search). */
  const loadMore = useCallback(async () => {
    const current = state.data;
    if (!current?.nextPage || !params.current || state.loadingMore) return;
    const ctl = new AbortController();
    searchCtl.current = ctl;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const next = await explore(params.current, langRef.current, current.nextPage, ctl.signal);
      if (ctl.signal.aborted) return;
      setState((s) => {
        if (!s.data) return s;
        const seenS = new Set(s.data.stays.map((x) => x.id));
        const seenP = new Set(s.data.places.map((x) => x.id));
        return {
          ...s,
          loadingMore: false,
          data: {
            ...s.data,
            stays: [...s.data.stays, ...next.stays.filter((x) => !seenS.has(x.id))],
            places: [...s.data.places, ...next.places.filter((x) => !seenP.has(x.id))],
            nextPage: next.nextPage,
          },
        };
      });
    } catch (err) {
      if (err instanceof ApiFailure && err.code === 'ABORTED') return;
      setState((s) => ({ ...s, loadingMore: false }));
    }
  }, [state.data, state.loadingMore]);

  // Short recommendations for items that don't have one yet (new results or new pages).
  const data = state.data;
  useEffect(() => {
    if (!data) return;
    recCtl.current?.abort();
    const ctl = new AbortController();
    recCtl.current = ctl;
    const missing = factsFor(data, state.recs);
    if (!missing.length) return;
    setState((s) => ({ ...s, recsPending: true }));
    fetchRecommendations(
      { kind: data.intent === 'stays' ? 'hotels' : 'places', context: data.query, budget: data.maxPrice, lang, items: missing },
      ctl.signal,
    )
      .then((r) => {
        if (!ctl.signal.aborted) setState((s) => ({ ...s, recsPending: false, recs: { ...s.recs, ...r.recommendations } }));
      })
      .catch(() => {
        if (!ctl.signal.aborted) setState((s) => ({ ...s, recsPending: false }));
      });
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recs intentionally excluded (would loop)
  }, [data, lang]);

  useEffect(
    () => () => {
      searchCtl.current?.abort();
      recCtl.current?.abort();
    },
    [],
  );

  /** Back to the empty start screen (cancels anything in flight). */
  const reset = useCallback(() => {
    searchCtl.current?.abort();
    setState(INITIAL);
  }, []);

  return { state, search, loadMore, reset };
}
