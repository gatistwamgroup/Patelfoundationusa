/**
 * Post-build prerender.
 *
 * The site is a client-side React app, so search engines and link-preview bots
 * (WhatsApp, Facebook, LinkedIn, email clients) that do not run JavaScript only
 * see an empty <div id="root">. This script opens every public route in a
 * headless browser after `vite build`, and saves the fully rendered HTML to
 * dist/<route>/index.html. The hosting platform serves those static files first
 * (before the "/* /index.html 200" rewrite in public/_redirects), and the React
 * app then takes over in the browser exactly as before.
 *
 * It never fails the build: if the browser cannot start, the normal SPA build in
 * dist/ is left untouched (index.html still carries the <noscript> fallback).
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const PORT = 4173 + Math.floor(Math.random() * 500);

const STATIC_ROUTES = [
  '/', '/about', '/programs', '/stories', '/get-involved', '/gallery',
  '/donate', '/event', '/contact', '/privacy', '/terms',
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.xml': 'application/xml',
  '.txt': 'text/plain', '.mp3': 'audio/mpeg',
};

// Story ids come from src/data/stories.ts so new stories are picked up automatically.
async function storyRoutes() {
  try {
    const src = await readFile(path.resolve(__dirname, '../src/data/stories.ts'), 'utf8');
    const ids = [...src.matchAll(/^\s{4,8}id:\s*(\d+)\s*,/gm)].map((m) => m[1]);
    return [...new Set(ids)].map((id) => `/stories/${id}`);
  } catch {
    return [];
  }
}

// Tiny static server with SPA fallback (so client routes load during rendering).
function serve() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        let file = path.join(DIST, urlPath);
        if (!file.startsWith(DIST)) throw new Error('bad path');
        let s = await stat(file).catch(() => null);
        if (s?.isDirectory()) { file = path.join(file, 'index.html'); s = await stat(file).catch(() => null); }
        if (!s) file = path.join(DIST, 'index.html');
        const buf = await readFile(file);
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        res.end(buf);
      } catch {
        res.writeHead(404); res.end('not found');
      }
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

async function main() {
  if (!existsSync(path.join(DIST, 'index.html'))) {
    console.warn('[prerender] dist/index.html not found - run `vite build` first. Skipping.');
    return;
  }

  let puppeteer;
  try {
    puppeteer = (await import('puppeteer')).default;
  } catch {
    console.warn('[prerender] puppeteer is not installed. Skipping (site still works as a normal SPA).');
    return;
  }

  const routes = [...STATIC_ROUTES, ...(await storyRoutes())];
  const server = await serve();
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  } catch (err) {
    console.warn('[prerender] Could not start a headless browser. Skipping.', err?.message || err);
    server.close();
    return;
  }

  let ok = 0;
  for (const route of routes) {
    const page = await browser.newPage();
    try {
      await page.setViewport({ width: 1280, height: 900 });
      // Skip the intro preloader so real content is rendered immediately.
      await page.evaluateOnNewDocument(() => {
        try { sessionStorage.setItem('hasShownPreloader', 'true'); } catch (e) {}
      });
      // Do not wait on third-party analytics/payment scripts or remote stock photos.
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const url = req.url();
        const local = url.startsWith(`http://127.0.0.1:${PORT}`);
        if (!local && ['image', 'media', 'font'].includes(req.resourceType())) return req.abort();
        if (!local && /paypal|google-analytics|googletagmanager/.test(url)) return req.abort();
        req.continue();
      });

      await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForSelector('main, h1', { timeout: 20000 });
      // Let lazy-loaded sections and the SEO <head> updates settle.
      await new Promise((r) => setTimeout(r, 2500));

      // Remove runtime-only state so the browser re-initialises cleanly.
      await page.evaluate(() => {
        document.documentElement.className = document.documentElement.className
          .split(/\s+/).filter((c) => c && !c.startsWith('lenis')).join(' ');
        document.documentElement.removeAttribute('style');
        document.body.removeAttribute('style');
        document.querySelectorAll('script#schema-org-jsonld').forEach((el) => el.setAttribute('data-prerendered', 'true'));
      });

      const html = '<!DOCTYPE html>\n' + (await page.evaluate(() => document.documentElement.outerHTML));
      const textLen = (await page.evaluate(() => (document.body.innerText || '').trim().length));
      if (textLen < 200) throw new Error(`rendered page looks empty (${textLen} chars)`);

      const outDir = route === '/' ? DIST : path.join(DIST, route);
      await mkdir(outDir, { recursive: true });
      await writeFile(path.join(outDir, 'index.html'), html, 'utf8');
      ok += 1;
      console.log(`[prerender] ${route}  (${textLen} chars of text)`);
    } catch (err) {
      console.warn(`[prerender] ${route} failed: ${err?.message || err} - left as normal SPA page`);
    } finally {
      await page.close().catch(() => {});
    }
  }

  await browser.close();
  server.close();
  console.log(`[prerender] done: ${ok}/${routes.length} pages saved as static HTML`);
}

main().catch((err) => {
  console.warn('[prerender] unexpected error, skipping:', err?.message || err);
}).finally(() => process.exit(0));
