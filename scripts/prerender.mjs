// Injects the server-rendered homepage into dist/index.html, inlines the (small)
// stylesheet to remove the render-blocking request, then removes the SSR bundle.
import { readFile, writeFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const { render } = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href);
const file = resolve(root, 'dist/index.html');
let html = await readFile(file, 'utf8');
if (!html.includes('<div id="root"></div>')) throw new Error('root placeholder not found');
html = html.replace('<div id="root"></div>', `<div id="root">${render()}</div>`);

const link = /<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/.exec(html);
if (link) {
  const css = await readFile(resolve(root, 'dist', link[1].slice(1)), 'utf8');
  html = html.replace(link[0], () => `<style>${css}</style>`);
}
await writeFile(file, html);
await rm(resolve(root, 'dist-ssr'), { recursive: true, force: true });
console.log('prerendered dist/index.html');
