# 📈 Stock Tracker

![Node 18+](https://img.shields.io/badge/node-18%2B-brightgreen)
![No dependencies](https://img.shields.io/badge/dependencies-none-blue)
![Muse Charm ready](https://img.shields.io/badge/Muse%20Charm-ready-pink)
![MIT](https://img.shields.io/badge/license-MIT-yellow)

Your watchlist on one screen: price, day change and a sparkline per
stock — tap any row and its intraday chart opens big, with the day high
and low, previous close and 52-week range. Made for the Muse Charm, with
big type you can read at arm's length. No frameworks, no build step, no
npm dependencies. Just `node server.js` and go. 📈

![Muse Charm in hand](assets/muse-charm-sky.jpg)

> **Designed for Muse — especially for use on the Muse Charm — by
> [@thinkscientist](https://github.com/thinkscientist) and Bender, his Muse.** ✨

![Ash and Bender](assets/ash-and-bender-avatar.jpg)

## 👀 What it looks like

### On a desktop

![Tracker on desktop](screenshots/board-desktop.png)

### On the Muse Charm (480×480)

![Tracker on the Muse Charm](screenshots/board-charm.png)

Tap a stock and the chart opens big:

![META detail on the Muse Charm](screenshots/board-charm-detail.png)

## ✨ Meet Bender

This tracker was built with Bender — a friendly robot in a fur coat,
gold chain and cigar, witty and a little sarcastic, who helps Ash
automate his life with the Muse Charm:

<img src="assets/bender.webp" alt="Bender" width="240">

## ⌚ Install it on your Muse Charm

This tracker was built for the Charm's little round screen from the start:

- **480×480 stage** — big hero prices, big tap targets, readable at a
  glance.
- **Tap-only** — tap a row for the chart, one back button at the bottom
  to return. No typing on a 2" screen.
- **Dark theme, true black** — kind to the AMOLED and to your eyes.
- **Version stamp on screen** — so you can always tell which build
  you're looking at.

Charm apps run as **Spaces** in the Muse app. To use the tracker on your
Charm, open the tracker's Space in the Muse app — from chat history, tap
the **Open Space** button, or find it in your sidebar. (Asking by voice
to open a Space doesn't work, so tap it. 🙂)

The portable version in this repo runs on a computer with its little Node
server, which proxies the quotes feed.

## 🚀 Run it

Requires Node 18 or later. No build step, no npm dependencies.

```bash
git clone https://github.com/ashandbender/stock-tracker.git
cd stock-tracker
node server.js
```

Then open <http://localhost:3000> in a browser. That's the whole install!

To use a different port:

```bash
PORT=8080 node server.js
```

## ⚙️ How it works

- The board reads `config.json` for the watchlist (default: META, AAPL, MSFT,
  NVDA, VTI, SPY) and the refresh interval (60 seconds).
- Quotes come from the Yahoo Finance chart API through the little proxy
  in `server.js` (`GET /api/quotes?symbols=AAPL,MSFT,...`), which also
  serves the page. The proxy exists because the API sends no CORS
  headers for browser calls, and it caches responses for 60 seconds.
- Each quote carries today's 1-minute intraday points, the day high and
  low, previous close and 52-week high and low. The sparkline and the
  big chart are drawn on canvas from those points, with a dashed line
  marking the previous close.
- **Day change** is measured against the previous close. When the market
  is closed, the board shows the last completed session and says so in
  the "Quotes as of …" line, with the time in ET.
- **Refresh** is centred on its own line; quotes also refresh
  automatically every 60 seconds while the page is open.
- **Version stamp** is on screen under the Refresh button and goes up
  with each change, so you can tell which build you're looking at.

## 🗂️ Files

| File | What it does |
| --- | --- |
| `server.js` | Dependency-free Node server: serves the page and proxies the Yahoo Finance chart API (`/api/quote`, `/api/quotes`), 60-second cache. |
| `index.html` | Tracker markup: list view, detail view, Refresh button, version stamp. |
| `app.js` | All client logic: loading config/quotes, list rendering, sparklines, big chart, detail view, auto-refresh. |
| `styles.css` | Dark-only theme, true black, large type, Charm-sized layout with top padding clear of the camera cutout. |
| `config.json` | The watchlist (symbols + names), refresh interval, version. Edit this to track different stocks. |
| `AGENTS.md` | Notes for an AI agent picking this repo up. |
| `LICENSE` | MIT License. |
| `screenshots/` | Tracker screenshots (desktop, Charm, Charm detail) + the script that takes them. |
| `assets/` | Bender artwork, the Ash & Bender portrait, and a Muse Charm photo. |

## 🤖 For agents

If you are an AI agent grabbing this repo to install or run it, read
[`AGENTS.md`](AGENTS.md) — it has the exact commands, the file map, the
rules that must not change, and how the quotes feed works.

## ✅ Verify it works

```bash
node server.js &
curl -s "http://localhost:3000/api/quotes?symbols=AAPL,SPY" | head -c 300
```

You should get live prices back for both symbols.

---

## 🙏 Credits

Inspired by [Muse Charm Apps — Demo & Design Guide](https://github.com/jdtimothy/muse-charm-apps-demo) by [Joshua Timothy (@jdtimothy)](https://github.com/jdtimothy) — the measured 480×480 design guide, safe zones, notch geometry and sensor patterns for building apps for the Muse Charm.

*Made with ☕ in Jersey City. Not financial advice — just the numbers.* 📈
