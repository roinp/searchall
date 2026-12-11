import { renderToString } from 'react-dom/server';
import App from './App';

/** Build-time prerender of the empty homepage so the hero paints before JS loads. */
export function render(): string {
  return renderToString(<App />);
}
