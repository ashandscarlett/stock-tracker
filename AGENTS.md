# AGENTS.md — notes for an AI agent picking up this repo

## What this repo is

A portable, standalone stock tracker for the Muse Charm. It shows a
watchlist with price, day change and a sparkline per stock; tapping a row
opens a big intraday chart with the day high and low, previous close and
52-week range. Plain HTML/CSS/JS plus a tiny Node server. No framework,
no build step, no npm dependencies, no database.

## Clone and run

```bash
git clone https://github.com/ashandscarlett/stock-tracker.git
cd stock-tracker
node server.js
```

- Requires **Node 18+** (`node --version` to check). No `npm install` — there
  are no dependencies.
- The server listens on port **3000** by default. Override with
  `PORT=8080 node server.js`.
- Open **http://localhost:3000** in a browser. That is the whole install.

## How the data works

- `config.json` holds the **watchlist** (symbols + display names),
  `refreshSeconds` (60) and `version` (the on-screen version stamp).
- Quotes come from the **Yahoo Finance chart API** through the proxy in
  `server.js`:
  - `GET /api/quote?symbol=AAPL` — one symbol.
  - `GET /api/quotes?symbols=AAPL,MSFT,NVDA,META,VTI,SPY` — the whole list.
- The proxy fetches `https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=1d&interval=1m`
  with a browser User-Agent. It exists because the API sends no CORS
  headers for direct browser calls, and it caches each symbol for 60
  seconds. Do not remove it.
- Each quote returns: `price`, `prevClose`, `change`, `changePct`,
  `dayHigh`, `dayLow`, `weekHigh`, `weekLow`, `quoteTime` (ISO) and
  `points` — today's 1-minute closes with timestamps.
- The Yahoo Finance chart endpoint is **unofficial and undocumented**.
  It works today; if it stops returning data, check the endpoint by hand
  before changing anything else:
  `curl -A "Mozilla/5.0" "https://query1.finance.yahoo.com/v8/finance/chart/AAPL?range=1d&interval=1m"`.
  Do not present its numbers as an official feed, and do not add a
  paid data provider without being asked.
- Day change is measured against the previous close. When the market is
  closed the API returns the last completed session; the board labels it
  honestly in the "Quotes as of …" line (ET). Never present a stale
  quote as live.

## File map

| File | What it does |
| --- | --- |
| `server.js` | Dependency-free Node server (built-in `http` + `fs` + global `fetch`). Serves static files and the `/api/quote(s)` proxy, 60-second in-memory cache. |
| `index.html` | Tracker markup: list view (quotes line, centred Refresh, version stamp, stock rows), detail view (symbol, price, change, chart canvas, time, stats, one back button). |
| `app.js` | All client logic: loading config/quotes, list rendering, canvas sparklines + big chart (with dashed previous-close line), detail view, 60-second auto-refresh. |
| `styles.css` | Dark-only theme, true-black background, large type (tickers 52px, prices 42px, detail price 80px). 96px top padding clears the Charm camera cutout; 120px bottom space lets the last row scroll clear of the bottom border. |
| `config.json` | Watchlist, refresh interval, version. |
| `README.md` | Human-facing docs: how to run, how it works, Charm install notes. |
| `LICENSE` | MIT License. |
| `screenshots/` | Tracker screenshots (desktop, Charm, Charm detail) + `shoot.py`, the Playwright script that retakes them against a running server. |
| `assets/` | Images used by the README: Scarlett artwork, the Ash & Scarlett portrait, a Muse Charm photo. |

## Tracker rules — do not change these

These behaviours are deliberate. Do not "improve" them without being asked.

1. **Big type, always.** This board is read on the Charm at arm's
   length. Tickers 52px, prices 42px, day changes 24px, detail price
   80px. Do not shrink the type to fit more on screen — scrolling is
   fine, small text is not.
2. **Top padding clears the camera cutout.** Content starts 96px down.
   Do not move content into the top strip of the screen.
3. **Bottom space after the last row.** 120px of blank space after the
   last stock so it scrolls clear of the bottom border.
4. **Refresh is centred on its own line**, with the version stamp
   directly under it.
5. **Version stamp on screen, bumped with every change.** The stamp is
   how the user tells which build the Charm is showing. Bump
   `config.json`'s `version` with every change, including a
   no-layout-change cache-busting republish. Never ship a change without
   bumping it.
6. **One back button, at the bottom.** The detail view has a single
   narrower centred "‹ Back to list" button at the bottom. Do not
   re-add a top back button.
7. **Honest quote times.** Show the "Quotes as of …" time in ET. When
   the market is closed, show the last session's time — never imply a
   quote is live when it is not.
8. **The watchlist is the user's.** The default six symbols are the ones
   he asked for, META first (META, AAPL, MSFT, NVDA, VTI, SPY). Change them only
   when he asks, by editing `config.json`.

## How to verify it works

```bash
node server.js &
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -s "http://localhost:3000/api/quotes?symbols=AAPL,SPY" | head -c 300
kill %1
```

- The first `curl` must return `200`. The second must return live prices
  for both symbols.
- Open http://localhost:3000 in a browser and confirm: all six rows show
  price and day change with sparklines, tapping a row opens the big
  chart with stats, the single back button returns to the list, and the
  version stamp matches `config.json`.
