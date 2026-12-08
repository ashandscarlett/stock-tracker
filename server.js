// Stock Tracker — tiny dependency-free server (Node 18+).
// Serves the board and proxies the Yahoo Finance chart API, because the
// API sends no CORS headers for browser calls. No build step, no npm deps.
//
//   GET /api/quote?symbol=AAPL            one symbol, today's session
//   GET /api/quotes?symbols=AAPL,MSFT...  the whole watchlist at once
//
// Responses are cached in memory for 60 seconds so a refresh storm does
// not hammer the upstream API.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const CACHE_MS = 60 * 1000;
const cache = new Map();

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

function pick(obj, ...keys) {
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  return null;
}

async function fetchQuote(symbol) {
  const key = symbol.toUpperCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(key)}?range=1d&interval=1m`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`upstream ${res.status} for ${key}`);
  const body = await res.json();
  const result = body?.chart?.result?.[0];
  if (!result) throw new Error(`no data for ${key}`);
  const meta = result.meta || {};
  const closes = (result.indicators?.quote?.[0]?.close || []).filter((v) => v !== null && v !== undefined);
  const times = result.timestamp || [];
  const price = pick(meta, 'regularMarketPrice');
  const prevClose = pick(meta, 'chartPreviousClose', 'previousClose');
  const change = price !== null && prevClose !== null ? price - prevClose : null;
  const changePct = change !== null && prevClose ? (change / prevClose) * 100 : null;
  const data = {
    symbol: key,
    name: pick(meta, 'longName', 'shortName', key),
    price,
    prevClose,
    change,
    changePct,
    dayHigh: pick(meta, 'regularMarketDayHigh'),
    dayLow: pick(meta, 'regularMarketDayLow'),
    weekHigh: pick(meta, 'fiftyTwoWeekHigh'),
    weekLow: pick(meta, 'fiftyTwoWeekLow'),
    quoteTime: meta.regularMarketTime ? new Date(meta.regularMarketTime * 1000).toISOString() : null,
    points: times.map((t, i) => ({ t: t * 1000, c: (result.indicators.quote[0].close || [])[i] }))
      .filter((p) => p.c !== null && p.c !== undefined),
    closes,
  };
  cache.set(key, { at: Date.now(), data });
  return data;
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/api/quote' || u.pathname === '/api/quotes') {
    try {
      const symbols = (u.searchParams.get('symbols') || u.searchParams.get('symbol') || '')
        .split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
      if (!symbols.length) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'symbols required' }));
        return;
      }
      const out = await Promise.all(symbols.map((s) => fetchQuote(s)));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(u.pathname === '/api/quote' ? out[0] : out));
    } catch (e) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    }
    return;
  }
  const urlPath = decodeURIComponent(u.pathname);
  const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); res.end('forbidden'); return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Stock Tracker on http://localhost:${PORT}`);
});
