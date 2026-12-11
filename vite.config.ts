import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

const SERVER_KEYS = ['SERPAPI_KEY', 'OPENAI_API_KEY', 'OPENAI_MODEL'];

/**
 * Dev-only: serves /api/* by loading the same handlers Vercel deploys
 * (api/<name>.ts exporting GET / POST with Web Request → Response).
 * Lets `npm run dev` work without the Vercel CLI.
 */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url ?? '';
        const match = /^\/api\/([a-z-]+)(?:\?|$)/.exec(url);
        if (!match) return next();
        // Re-read .env.local on every API call so newly added keys work without a restart.
        const env = loadEnv(server.config.mode, process.cwd(), '');
        for (const key of SERVER_KEYS) {
          if (env[key]) process.env[key] = env[key];
          else delete process.env[key];
        }
        try {
          const mod = await server.ssrLoadModule(`/api/${match[1]}.ts`);
          const method = (req.method ?? 'GET').toUpperCase();
          const handler = mod[method];
          if (typeof handler !== 'function') {
            res.statusCode = 405;
            return res.end('Method Not Allowed');
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
          }
          headers.set('x-forwarded-for', req.socket.remoteAddress ?? '127.0.0.1');
          const request = new Request(`http://${req.headers.host}${url}`, {
            method,
            headers,
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          });
          const response: Response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.ssrFixStacktrace(err as Error);
          console.error(err);
          res.statusCode = 500;
          res.end('Internal error');
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Expose server-side secrets to the dev API handlers only (never to the client bundle).
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of SERVER_KEYS) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), tailwindcss(), devApi()],
    // Bind IPv4 explicitly: on Windows Node may listen on [::1] only, and browsers
    // resolving localhost → 127.0.0.1 then can't connect.
    server: { host: '127.0.0.1', port: 5173 },
    preview: { host: '127.0.0.1', port: 4173 },
    build: {
      target: 'es2022',
      cssCodeSplit: false,
      modulePreload: { polyfill: false },
      reportCompressedSize: true,
    },
  };
});
