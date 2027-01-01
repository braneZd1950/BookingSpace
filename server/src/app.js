import * as Sentry from '@sentry/node';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import env from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import api from './modules/index.js';
import { HttpError } from './utils/httpError.js';

const app = express();
const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Render / reverse proxies: needed for correct client IP on rate limits.
if (env.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

// Prevent Express from parsing ?foo[$ne]= into objects (NoSQL operator injection via query).
app.set('query parser', 'simple');

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        'https://accounts.google.com',
        'https://apis.google.com',
        // GA4 loads only after privacy consent (client); CSP must allow the host.
        'https://www.googletagmanager.com',
        'https://www.google-analytics.com',
      ],
      // No 'unsafe-inline' — Vite emits hashed CSS files; Google Fonts via link.
      styleSrc: ["'self'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: [
        "'self'",
        'data:',
        'blob:',
        'https://res.cloudinary.com',
        'https://*.googleusercontent.com',
        'https://www.google-analytics.com',
        'https://www.googletagmanager.com',
      ],
      connectSrc: [
        "'self'",
        'https://*.sentry.io',
        'https://accounts.google.com',
        'https://www.google-analytics.com',
        'https://analytics.google.com',
        'https://region1.google-analytics.com',
        'https://*.google-analytics.com',
      ],
      frameSrc: ["'self'", 'https://accounts.google.com'],
      mediaSrc: ["'self'", 'blob:', 'https://res.cloudinary.com'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      ...(env.nodeEnv === 'production' ? { upgradeInsecureRequests: [] } : {}),
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const localDevOrigins = env.nodeEnv === 'production'
  ? []
  : [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost:4174',
    'http://127.0.0.1:4174',
    // Expo Metro / Expo web (native app UI)
    'http://localhost:8081',
    'http://127.0.0.1:8081',
    'http://localhost:8082',
    'http://127.0.0.1:8082',
    'http://localhost:8083',
    'http://127.0.0.1:8083',
  ];

const allowedOrigins = new Set(
  [
    ...env.clientOrigins,
    ...localDevOrigins,
  ].filter(Boolean),
);

function isLocalExpoOrigin(origin) {
  if (env.nodeEnv === 'production' || !origin) return false;
  try {
    const url = new URL(origin);
    const localHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
    return localHost && port >= 8081 && port <= 8099;
  } catch {
    return false;
  }
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin) || isLocalExpoOrigin(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', (req, res, next) => {
  // Paid / membership videos must never be world-readable via static paths.
  if (String(req.path || '').includes('/video/')) {
    next(new HttpError(404, 'Not found', { code: 'NOT_FOUND' }));
    return;
  }
  next();
}, express.static(path.resolve(process.cwd(), 'uploads'), {
  fallthrough: true,
  index: false,
}));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    sentry: Boolean(String(process.env.SENTRY_DSN || '').trim()),
  });
});

app.get('/api/ready', async (req, res) => {
  try {
    const mongoose = (await import('mongoose')).default;
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      res.status(503).json({ ok: false });
      return;
    }
    await mongoose.connection.db.admin().ping();
    res.status(200).json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

// Intentional crash for Sentry first-error verification (non-production only).
if (env.nodeEnv !== 'production') {
  app.get('/api/debug-sentry', () => {
    throw new Error('Sentry debug error (blizari-api)');
  });
}

// Safe ping: sends a message (not a crash). In production require SENTRY_VERIFY_TOKEN.
app.get('/api/sentry-ping', async (req, res) => {
  const dsn = String(process.env.SENTRY_DSN || '').trim();
  if (!dsn) {
    res.status(503).json({ ok: false, error: 'SENTRY_DSN not configured' });
    return;
  }
  const expected = String(process.env.SENTRY_VERIFY_TOKEN || '').trim();
  if (env.nodeEnv === 'production') {
    if (!expected || String(req.query.token || '') !== expected) {
      res.status(404).json({ ok: false });
      return;
    }
  }
  const msg = `sentry-ping ${new Date().toISOString()}`;
  const eventId = Sentry.captureMessage(msg, 'error');
  await Sentry.flush(8000);
  res.json({ ok: true, eventId, msg });
});

app.use('/api', api);

const clientDist = resolveClientDist();
if (clientDist) {
  console.log(`[web] serving SPA from ${clientDist}`);

  // Canonical URLs without trailing slash (except "/").
  // Relative Location only — never trust raw req.path/url for open redirects.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    if (req.path.length <= 1 || !req.path.endsWith('/')) {
      next();
      return;
    }

    let pathname = req.path;
    while (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    // Same-host relative path only (blocks //evil.com and scheme URLs).
    if (
      !pathname.startsWith('/')
      || pathname.startsWith('//')
      || pathname.includes('\\')
      || pathname.includes('://')
    ) {
      next();
      return;
    }

    const qIndex = req.url.indexOf('?');
    const search = qIndex >= 0 ? req.url.slice(qIndex) : '';
    const base = 'https://local.invalid';
    let location;
    try {
      const parsed = new URL(`${pathname}${search}`, base);
      if (parsed.origin !== base) {
        next();
        return;
      }
      location = `${parsed.pathname}${parsed.search}`;
    } catch {
      next();
      return;
    }
    if (
      !location.startsWith('/')
      || location.startsWith('//')
      || location.includes('://')
    ) {
      next();
      return;
    }

    res.redirect(301, location);
  });

  // Defense-in-depth: keep private app shells out of search indexes.
  app.use((req, res, next) => {
    const p = req.path || '';
    const privatePath = (
      p.startsWith('/api')
      || p.startsWith('/s/')
      || p.startsWith('/stranica')
      || p.startsWith('/admin')
      || p.startsWith('/analitika')
      || p.startsWith('/login')
      || p.startsWith('/register')
      || p.startsWith('/prijava')
      || p.startsWith('/registracija')
      || p.startsWith('/postavljanje')
      || p.startsWith('/zaboravljena-lozinka')
      || p.startsWith('/nova-lozinka')
      || p.startsWith('/potvrda-emaila')
      || p.startsWith('/uploads')
    );
    if (privatePath) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  // redirect:false — otherwise /cijene (dir with prerender index.html) → /cijene/
  // which our trailing-slash 301 sends back to /cijene (infinite loop).
  app.use(express.static(clientDist, {
    index: false,
    fallthrough: true,
    redirect: false,
  }));

  // Prefer build-time prerendered HTML: /path → dist/path/index.html
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    if (req.path === '/' || req.path === '') {
      next();
      return;
    }

    const relative = req.path.replace(/^\/+/, '');
    const prerendered = path.join(clientDist, relative, 'index.html');
    if (fs.existsSync(prerendered)) {
      res.sendFile(prerendered, (err) => {
        if (err) next(err);
      });
      return;
    }
    next();
  });

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
}

app.use(notFound);

Sentry.setupExpressErrorHandler(app, {
  shouldHandleError(error) {
    const status = Number(error?.status || error?.statusCode || 500);
    return status >= 500;
  },
});
app.use(errorHandler);

function resolveClientDist() {
  if (env.serveClient === 'false') return null;

  const candidates = [
    env.clientDist,
    path.join(serverRoot, 'public'),
    path.join(serverRoot, '..', 'client', 'dist'),
    path.join(process.cwd(), 'client', 'dist'),
    path.join(process.cwd(), '..', 'client', 'dist'),
  ].filter(Boolean);

  for (const dir of candidates) {
    const resolved = path.resolve(dir);
    if (fs.existsSync(path.join(resolved, 'index.html'))) {
      return resolved;
    }
  }

  if (env.serveClient === 'true') {
    console.warn('[web] SERVE_CLIENT=true but client/dist (index.html) was not found');
  }
  return null;
}

export default app;
