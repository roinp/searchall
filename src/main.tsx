import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { initialLang } from './i18n';

const el = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The production HTML is prerendered for the default view (Georgian, no query).
// Hydrate when the first client render matches it; otherwise render fresh.
const matchesPrerender = el.hasChildNodes() && !location.search && initialLang() === 'ka';
if (matchesPrerender) hydrateRoot(el, app);
else createRoot(el).render(app);
