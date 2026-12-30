import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface TmdbRawResult {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
}

function safeTmdbImagePath(rawPath: string | null | undefined, size: 'w500' | 'w1280'): string | undefined {
  if (!rawPath || typeof rawPath !== 'string') return undefined;
  if (!/^\/[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(rawPath)) return undefined;
  return `https://image.tmdb.org/t/p/${size}${rawPath}`;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      tmdbConfigured: Boolean(process.env.TMDB_API_KEY?.trim()),
    });
  });

  app.get('/api/tmdb/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const rawType = typeof req.query.type === 'string' ? req.query.type : 'multi';

    if (rawQuery.length < 2 || rawQuery.length > 100) {
      res.status(400).json({ error: 'Query must be between 2 and 100 characters.' });
      return;
    }

    const allowedEndpoints: Record<string, string> = {
      movie: '/3/search/movie',
      series: '/3/search/tv',
      multi: '/3/search/multi',
    };
    const endpoint = allowedEndpoints[rawType] ?? '/3/search/multi';

    const apiKey = process.env.TMDB_API_KEY?.trim();
    if (!apiKey) {
      res.json({ configured: false, results: [] });
      return;
    }

    try {
      const url = new URL(`https://api.themoviedb.org${endpoint}`);
      url.searchParams.set('query', rawQuery);
      url.searchParams.set('include_adult', 'false');
      url.searchParams.set('language', 'en-US');
      url.searchParams.set('page', '1');

      const headers: Record<string, string> = {
        Accept: 'application/json',
      };

      // Support both TMDB v4 Bearer read tokens and v3 API keys
      if (apiKey.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${apiKey}`;
      } else {
        url.searchParams.set('api_key', apiKey);
      }

      const upstream = await fetch(url.toString(), {
        headers,
        signal: AbortSignal.timeout(8000),
      });

      if (!upstream.ok) {
        res.status(502).json({
          configured: true,
          error: `TMDB returned status ${upstream.status}.`,
          results: [],
        });
        return;
      }

      const payload = (await upstream.json()) as { results?: TmdbRawResult[] };
      const items = Array.isArray(payload.results) ? payload.results : [];

      const results = items
        .filter((r) => {
          if (rawType === 'movie') return true;
          if (rawType === 'series') return true;
          return r.media_type === 'movie' || r.media_type === 'tv';
        })
        .slice(0, 8)
        .map((r) => {
          const isTv = rawType === 'series' || r.media_type === 'tv';
          const dateStr = isTv ? r.first_air_date : r.release_date;
          const year = dateStr && /^\d{4}/.test(dateStr) ? Number(dateStr.slice(0, 4)) : 2025;
          return {
            tmdbId: String(r.id),
            title: String(isTv ? r.name || 'Untitled' : r.title || 'Untitled'),
            type: isTv ? 'series' : 'movie',
            year,
            rating: Number((r.vote_average ?? 0).toFixed(1)),
            overview: String(r.overview || '').slice(0, 400),
            posterUrl: safeTmdbImagePath(r.poster_path, 'w500'),
            backdropUrl: safeTmdbImagePath(r.backdrop_path, 'w1280'),
          };
        });

      res.json({ configured: true, results });
    } catch {
      res.status(502).json({
        configured: true,
        error: 'Unable to reach TMDB right now.',
        results: [],
      });
    }
  });

  if (!IS_PROD) {
    // Provide a lightweight /@vite/client shim when HMR is disabled so Vite 8
    // CSS/module transforms work cleanly without opening failing WebSocket transports.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const parts = url.split('?');
  const [pathname, hash] = parts[0].split('#');
  const qs = parts[1] ? '&' + parts[1] : '';
  return pathname + '?' + queryToInject + qs + (hash ? '#' + hash : '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vesper server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
