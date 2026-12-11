import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../shared/types';
import { STRINGS, initialLang } from './i18n';
import { useExplore } from './hooks/useExplore';
import { ExploreForm } from './components/ExploreForm';
import { ExploreResults } from './components/ExploreResults';
import type { ExploreParams } from './lib/api';

/** Every visit (and every refresh) starts with an empty search. */
const EMPTY: ExploreParams = { q: '', checkIn: '', checkOut: '' };

/**
 * Georgian Mkhedruli → Mtavruli (U+10D0–10FA → U+1C90–1CBA): every letter
 * gets the same height, like Latin capitals. Latin goes through CSS uppercase.
 */
function caps(s: string): string {
  return s.replace(/[\u10D0-\u10FA\u10FD-\u10FF]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0xbc0));
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = STRINGS[lang];
  const { state, search, loadMore, reset } = useExplore(lang);
  const last = useRef<ExploreParams | null>(null);

  const onSearch = useCallback(
    (p: ExploreParams) => {
      last.current = p;
      void search(p);
    },
    [search],
  );

  const onRetry = useCallback(() => {
    if (last.current) void search(last.current);
  }, [search]);

  const onLoadMore = useCallback(() => void loadMore(), [loadMore]);

  const onClear = useCallback(() => {
    last.current = null;
    reset();
  }, [reset]);

  // Old links with ?q=… are cleaned up so a refresh never brings a search back.
  useEffect(() => {
    if (location.search) history.replaceState(null, '', location.pathname);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('lang', lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const hasResults = state.status !== 'idle';

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-10 sm:px-6">
      <header className="flex h-16 items-center justify-end">
        <button
          onClick={() => setLang(lang === 'ka' ? 'en' : 'ka')}
          className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 backdrop-blur transition hover:border-indigo-400/50 hover:text-indigo-200"
          lang={lang === 'ka' ? 'en' : 'ka'}
          title={lang === 'ka' ? 'Switch to English' : 'გადართვა ქართულზე'}
        >
          {lang === 'ka' ? 'EN' : 'ქარ'}
        </button>
      </header>

      <main className="flex-1">
        <div className={`text-center transition-all duration-500 ${hasResults ? 'pb-8 pt-0' : 'pb-10 pt-[8vh] sm:pt-[13vh]'}`}>
          <h1 className="mx-auto max-w-4xl">
            {/* Screen readers get the normal spelling; the visual title uses capitals. */}
            <span className="sr-only">
              {t.heroLead} {t.heroAccent} {t.heroRest} {t.heroLine2}
            </span>
            <span aria-hidden="true" className="block font-bold uppercase leading-[1.08] tracking-[0.01em] text-white text-[clamp(2.5rem,12vw,4.6rem)] sm:leading-[1.08]">
              <span className="block">
                {caps(t.heroLead)}{' '}
                <span className="relative mt-1 inline-block whitespace-nowrap max-sm:block max-sm:w-fit max-sm:mx-auto sm:mt-0">
                  <span className="text-gradient">{caps(t.heroAccent)}</span>
                  <svg
                    viewBox="0 0 300 20"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-2.5 w-full sm:-bottom-3 sm:h-3.5"
                  >
                    <defs>
                      <linearGradient id="hl" x1="0" x2="1">
                        <stop offset="0" stopColor="#60a5fa" />
                        <stop offset="1" stopColor="#c084fc" />
                      </linearGradient>
                    </defs>
                    <path d="M4 14C70 5 160 3 296 10" fill="none" stroke="url(#hl)" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
                  </svg>
                </span>
              </span>
              <span className="mt-1 block sm:mt-2">{caps(t.heroRest)}</span>
            </span>
            {/* The promise, set apart: thin gradient rules on both sides. */}
            <span aria-hidden="true" className="mt-6 flex items-center justify-center gap-3 sm:mt-8 sm:gap-5">
              <span className="hidden items-center sm:flex">
                <span className="h-px w-6 bg-gradient-to-r from-transparent to-blue-400/80 sm:w-20" />
                <span className="h-1.5 w-1.5 rotate-45 bg-blue-400" />
              </span>
              <span className="text-gradient whitespace-nowrap text-[clamp(0.8rem,3.9vw,1.65rem)] font-semibold leading-snug tracking-[0.05em]">
                {t.heroLine2}
              </span>
              <span className="hidden items-center sm:flex">
                <span className="h-1.5 w-1.5 rotate-45 bg-violet-400" />
                <span className="h-px w-6 bg-gradient-to-l from-transparent to-violet-400/80 sm:w-20" />
              </span>
            </span>
          </h1>
        </div>

        <ExploreForm t={t} loading={state.status === 'loading'} initial={EMPTY} onSearch={onSearch} onClear={onClear} />

        <div className="mt-12">
          <ExploreResults state={state} t={t} onRetry={onRetry} onLoadMore={onLoadMore} />
        </div>
      </main>

      <footer className="pt-12 text-center text-xs text-muted">{t.footer}</footer>
    </div>
  );
}
