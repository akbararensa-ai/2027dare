import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Strict in-memory real-time presence hub (Server-Sent Events)
// Tracks real active connections without burning Firestore heartbeat writes.
interface PresenceClient {
  id: string;
  res: Response;
  connectedAt: number;
}

const presenceClients = new Map<string, PresenceClient>();
const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const oembedCache = new Map<string, { title: string; authorName: string; thumbnailUrl: string; expiresAt: number }>();

// Simple per-client rate limiter for /api/youtube-oembed (keyed transiently in memory, never stored/logged)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

// Periodically prune expired rate-limit entries
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now > v.resetAt) {
      rateBuckets.delete(k);
    }
  }
}, 60_000).unref();

function getOnlineCount(): number {
  return Math.max(1, presenceClients.size);
}

function broadcastPresence(): void {
  const payload = `event: presence\ndata: ${JSON.stringify({ onlineCount: presenceClients.size })}\n\n`;
  for (const [id, client] of presenceClients.entries()) {
    try {
      client.res.write(payload);
    } catch {
      presenceClients.delete(id);
    }
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, onlineCount: getOnlineCount() });
  });

  // Real-time Server-Sent Events presence endpoint
  app.get('/api/presence', (req: Request, res: Response) => {
    const rawId = typeof req.query.clientId === 'string' ? req.query.clientId : '';
    const clientId = /^[a-zA-Z0-9_-]{8,64}$/.test(rawId)
      ? rawId
      : `conn-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const existing = presenceClients.get(clientId);
    if (existing) {
      try {
        existing.res.end();
      } catch {
        // ignore closed stream
      }
      presenceClients.delete(clientId);
    }

    presenceClients.set(clientId, {
      id: clientId,
      res,
      connectedAt: Date.now(),
    });

    broadcastPresence();

    // Lightweight keep-alive comment every 25s so proxies keep the SSE stream open
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        presenceClients.delete(clientId);
        broadcastPresence();
      }
    }, 25_000);

    const cleanup = () => {
      clearInterval(keepAlive);
      if (presenceClients.get(clientId)?.res === res) {
        presenceClients.delete(clientId);
        broadcastPresence();
      }
    };

    req.on('close', cleanup);
    req.on('error', cleanup);
  });

  // Safe, SSRF-protected YouTube oEmbed metadata lookup
  app.get('/api/youtube-oembed', async (req: Request, res: Response) => {
    const videoId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!YOUTUBE_ID_RE.test(videoId)) {
      res.status(400).json({ error: 'Invalid YouTube video ID.' });
      return;
    }

    const rateKey = req.ip || 'anonymous';
    if (!checkRateLimit(rateKey, 30, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const cached = oembedCache.get(videoId);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({
        videoId,
        title: cached.title,
        authorName: cached.authorName,
        thumbnailUrl: cached.thumbnailUrl,
      });
      return;
    }

    try {
      const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
      const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(endpoint, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(404).json({
          videoId,
          title: '',
          authorName: '',
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          embeddable: false,
        });
        return;
      }

      const data = (await response.json()) as { title?: unknown; author_name?: unknown };
      const title = typeof data.title === 'string' ? data.title.slice(0, 160) : '';
      const authorName = typeof data.author_name === 'string' ? data.author_name.slice(0, 80) : '';
      const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      oembedCache.set(videoId, {
        title,
        authorName,
        thumbnailUrl,
        expiresAt: Date.now() + 60 * 60 * 1000,
      });

      res.json({
        videoId,
        title,
        authorName,
        thumbnailUrl,
        embeddable: true,
      });
    } catch {
      res.status(502).json({
        videoId,
        title: '',
        authorName: '',
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dear 2027 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dear 2027 server:', err);
  process.exit(1);
});
