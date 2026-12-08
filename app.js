// Stock Tracker — client logic.
// Reads config.json (watchlist + version), fetches quotes from the local
// /api/quotes proxy (Yahoo Finance chart API, today's session), renders
// the list with sparklines, and draws the big intraday chart on tap.
'use strict';

const $ = (id) => document.getElementById(id);
const money = (n) => n === null || n === undefined ? '—' : '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = (n, suffix = '') => n === null || n === undefined ? '—' : (n > 0 ? '+' : '') + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + suffix;

let config = null;
let quotes = [];
let timer = null;

function drawLine(canvas, points, up) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  if (!points || points.length < 2) return;
  const vals = points.map((p) => p.c);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max - min < 1e-9) { max += 1; min -= 1; }
  const padX = 8, padY = 10;
  const x = (i) => padX + (i / (points.length - 1)) * (W - padX * 2);
  const y = (v) => padY + (1 - (v - min) / (max - min)) * (H - padY * 2);
  // Previous-close reference line (dashed) when we have it.
  if (Number.isFinite(points.prevClose)) {
    ctx.strokeStyle = '#525252';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, y(points.prevClose));
    ctx.lineTo(W - padX, y(points.prevClose));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Price line.
  ctx.strokeStyle = up ? '#4ade80' : '#f87171';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(x(i), y(p.c)) : ctx.lineTo(x(i), y(p.c))));
  ctx.stroke();
  // Fill under the line.
  ctx.lineTo(x(points.length - 1), H - padY);
  ctx.lineTo(x(0), H - padY);
  ctx.closePath();
  ctx.fillStyle = up ? 'rgba(74, 222, 128, 0.12)' : 'rgba(248, 113, 113, 0.12)';
  ctx.fill();
}

function fmtQuoteTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return 'Quotes as of ' + d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
    ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + ' ET';
}

function renderList() {
  const list = $('stockList');
  list.innerHTML = '';
  for (const q of quotes) {
    const up = (q.change ?? 0) >= 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stock';
    btn.innerHTML =
      `<span class="stock-row"><span class="stock-ticker">${q.symbol}</span>` +
      `<span class="stock-price">${money(q.price)}</span></span>` +
      `<span class="stock-sub"><span class="stock-name">${q.name}</span>` +
      `<span class="stock-change ${up ? 'up' : 'down'}">${signed(q.change)} (${signed(q.changePct, '%')})</span></span>` +
      `<canvas class="spark" width="1000" height="96"></canvas>`;
    btn.addEventListener('click', () => showDetail(q.symbol));
    list.appendChild(btn);
    const pts = (q.points || []).map((p) => ({ c: p.c }));
    pts.prevClose = q.prevClose;
    drawLine(btn.querySelector('.spark'), pts, up);
  }
  const latest = quotes.map((q) => q.quoteTime).filter(Boolean).sort().pop();
  $('quoteTime').textContent = fmtQuoteTime(latest);
  $('versionLabel').textContent = 'Version ' + config.version;
  $('footVersion').textContent = 'Version ' + config.version;
}

function showDetail(symbol) {
  const q = quotes.find((x) => x.symbol === symbol);
  if (!q) return;
  const up = (q.change ?? 0) >= 0;
  $('dSymbol').textContent = q.symbol;
  $('dName').textContent = q.name;
  $('dPrice').textContent = money(q.price);
  const ch = $('dChange');
  ch.textContent = `${signed(q.change)} (${signed(q.changePct, '%')}) today`;
  ch.className = 'detail-change ' + (up ? 'up' : 'down');
  const pts = (q.points || []).map((p) => ({ c: p.c }));
  pts.prevClose = q.prevClose;
  drawLine($('dChart'), pts, up);
  if (q.points && q.points.length) {
    const t0 = new Date(q.points[0].t);
    const t1 = new Date(q.points[q.points.length - 1].t);
    const fmt = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    $('dTime').textContent = `Today ${fmt(t0)} – ${fmt(t1)} ET`;
  } else {
    $('dTime').textContent = fmtQuoteTime(q.quoteTime);
  }
  const stats = [
    ['Day high', money(q.dayHigh)],
    ['Day low', money(q.dayLow)],
    ['Prev close', money(q.prevClose)],
    ['52w high', money(q.weekHigh)],
    ['52w low', money(q.weekLow)],
  ];
  $('dStats').innerHTML = stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('listView').hidden = true;
  $('detailView').hidden = false;
  window.scrollTo(0, 0);
}

function showList() {
  $('detailView').hidden = true;
  $('listView').hidden = false;
  window.scrollTo(0, 0);
}

async function load() {
  $('listError').hidden = true;
  try {
    const symbols = config.watchlist.map((w) => w.symbol).join(',');
    const res = await fetch('/api/quotes?symbols=' + encodeURIComponent(symbols));
    if (!res.ok) throw new Error('quotes unavailable (' + res.status + ')');
    const data = await res.json();
    // Keep config order; fall back to config names when the feed has none.
    quotes = config.watchlist.map((w) => {
      const q = data.find((d) => d.symbol === w.symbol) || {};
      return { ...q, symbol: w.symbol, name: q.name || w.name };
    });
    renderList();
  } catch (e) {
    const err = $('listError');
    err.textContent = 'Could not load quotes — ' + e.message + '. Tap Refresh to retry.';
    err.hidden = false;
  }
}

function schedule() {
  if (timer) clearInterval(timer);
  timer = setInterval(load, (config.refreshSeconds || 60) * 1000);
}

async function init() {
  try {
    config = await fetch('config.json').then((r) => r.json());
  } catch (e) {
    $('listError').textContent = 'Could not load config.json — is the server running?';
    $('listError').hidden = false;
    return;
  }
  $('refreshBtn').addEventListener('click', load);
  $('backBtn').addEventListener('click', showList);
  await load();
  schedule();
}

init();
