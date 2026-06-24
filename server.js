// src/server.js — Web server: dashboard + health + API
'use strict';

const express  = require('express');
const path     = require('path');
const fs       = require('fs');

const config    = require('./config');
const logger    = require('./logger');
const state     = require('./state');
const scheduler = require('./scheduler');
const messages  = require('./messages');

const app = express();
app.use(express.json());

// ─── Simple auth middleware for protected routes ───────────────────────────
function auth(req, res, next) {
  const pw = req.query.pw || req.headers['x-admin-password'];
  if (pw === config.adminPassword) return next();
  res.status(401).json({ error: 'Unauthorized — add ?pw=YOUR_ADMIN_PASSWORD' });
}

// ─── HEALTH — used by Railway uptime check ────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    ok:      true,
    status:  state.status,
    uptime:  process.uptime(),
    memory:  process.memoryUsage().rss,
    ts:      new Date().toISOString(),
  });
});

// ─── API — state dump ─────────────────────────────────────────────────────
app.get('/api/state', auth, (req, res) => {
  res.json(state.toJSON());
});

// ─── API — logs ───────────────────────────────────────────────────────────
app.get('/api/logs', auth, (req, res) => {
  const n = parseInt(req.query.n || '100', 10);
  res.json(logger.getLogs(n));
});

// ─── API — test message ───────────────────────────────────────────────────
app.post('/api/test', auth, async (req, res) => {
  if (!state.isConnected) {
    return res.status(503).json({ error: 'Bot not connected yet' });
  }
  const wa = require('./whatsapp');
  const msg = req.body?.message || null;
  if (msg) {
    await wa.sendText(msg);
    return res.json({ ok: true, sent: msg });
  }
  await scheduler.sendTestMessage({ sendText: wa.sendText, sendMedia: wa.sendMedia });
  res.json({ ok: true, sent: 'test message' });
});

// ─── API — send custom message ────────────────────────────────────────────
app.post('/api/send', auth, async (req, res) => {
  if (!state.isConnected) {
    return res.status(503).json({ error: 'Bot not connected yet' });
  }
  const { message } = req.body || {};
  if (!message) return res.status(400).json({ error: 'message required' });
  const wa = require('./whatsapp');
  const ok = await wa.sendText(message);
  res.json({ ok, message });
});

// ─── DASHBOARD — main HTML page ───────────────────────────────────────────
app.get('/', (req, res) => {
  const pw = req.query.pw || '';
  res.send(buildDashboard(pw));
});

// ─── Keep-alive self-ping (Railway idles free tier) ──────────────────────
function startKeepAlive() {
  const url = process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}/health`
    : `http://localhost:${config.port}/health`;

  setInterval(async () => {
    try {
      const http = require('http');
      const https = require('https');
      const lib = url.startsWith('https') ? https : http;
      lib.get(url, (r) => {
        logger.debug('PING', `Self-ping → ${r.statusCode}`);
      }).on('error', () => {});
    } catch (_) {}
  }, 4 * 60 * 1000); // every 4 minutes

  logger.info('PING', `Keep-alive pinging ${url} every 4min`);
}

// ─── Dashboard HTML ───────────────────────────────────────────────────────
function buildDashboard(pw) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Birthday Bot 🎂</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Mono:ital,wght@0,400;0,500;1,400&family=Lora:ital,wght@0,400;1,400;1,600&display=swap');

:root {
  --bg:    #0d0208;
  --card:  #180610;
  --rose:  #ff3d6e;
  --blush: #ff8fab;
  --gold:  #ffb830;
  --dim:   #6b3050;
  --text:  #fce8ee;
  --sub:   #9a6070;
  --green: #2cff8a;
  --border: rgba(255,61,110,0.15);
}
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'DM Mono',monospace; background:var(--bg); color:var(--text); min-height:100vh; }

/* grain overlay */
body::before {
  content:''; position:fixed; inset:0; pointer-events:none; z-index:0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
  opacity:0.4;
}

.wrap { position:relative; z-index:1; max-width:900px; margin:0 auto; padding:2rem 1.25rem 4rem; }

/* top bar */
.topbar {
  display:flex; align-items:center; justify-content:space-between;
  padding:1rem 1.5rem; background:var(--card);
  border:1px solid var(--border); border-radius:0.75rem; margin-bottom:1.5rem;
}
.topbar-brand { font-family:'Syne',sans-serif; font-weight:800; font-size:1.1rem; letter-spacing:0.03em; }
.topbar-brand span { color:var(--rose); }
.pill {
  display:flex; align-items:center; gap:0.4rem;
  padding:0.3rem 0.85rem; border-radius:2rem;
  font-size:0.72rem; border:1px solid var(--border);
  background:rgba(255,61,110,0.06); color:var(--blush);
}
.dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }
.dot.green  { background:var(--green); box-shadow:0 0 6px var(--green); }
.dot.red    { background:var(--rose);  animation:blink 1.2s infinite; }
.dot.amber  { background:var(--gold); }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.2} }

/* hero */
.hero {
  text-align:center; padding:3rem 1rem;
  background:radial-gradient(ellipse at 50% 0%, rgba(255,61,110,0.12) 0%, transparent 70%),
             var(--card);
  border:1px solid var(--border); border-radius:1rem; margin-bottom:1.5rem;
}
.hero-eyebrow { font-size:0.7rem; letter-spacing:0.2em; color:var(--dim); text-transform:uppercase; margin-bottom:1rem; }
.hero h1 { font-family:'Lora',serif; font-style:italic; font-size:clamp(2rem,5vw,3.5rem); color:var(--text); line-height:1.1; margin-bottom:0.5rem; }
.hero h1 em { color:var(--rose); font-style:italic; }
.hero-sub { font-size:0.82rem; color:var(--sub); margin-bottom:1.5rem; }

/* QR section */
.qr-wrap { display:inline-block; padding:1rem; background:white; border-radius:0.75rem; }
.qr-wrap img { width:220px; height:220px; display:block; }
.qr-hint { font-size:0.75rem; color:var(--sub); margin-top:0.75rem; }

/* clock */
.clock { font-family:'Syne',sans-serif; font-size:3rem; font-weight:800; color:var(--rose); letter-spacing:0.05em; margin-top:1rem; }
.clock-label { font-size:0.7rem; color:var(--dim); letter-spacing:0.15em; text-transform:uppercase; margin-top:0.25rem; }

/* grid */
.grid2 { display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem; }
.grid3 { display:grid; grid-template-columns:repeat(3,1fr); gap:1rem; margin-bottom:1rem; }

/* cards */
.card {
  background:var(--card); border:1px solid var(--border);
  border-radius:0.875rem; padding:1.25rem;
}
.card-label { font-size:0.65rem; text-transform:uppercase; letter-spacing:0.15em; color:var(--dim); margin-bottom:0.75rem; }
.card-val   { font-family:'Syne',sans-serif; font-weight:800; font-size:2rem; color:var(--text); }
.card-sub   { font-size:0.75rem; color:var(--sub); margin-top:0.25rem; }

/* log */
.log-box { background:#07010d; border:1px solid var(--border); border-radius:0.75rem; padding:1rem; height:280px; overflow-y:auto; font-size:0.75rem; line-height:1.7; }
.log-line { display:flex; gap:0.75rem; }
.log-ts   { color:var(--dim); flex-shrink:0; }
.log-tag  { color:var(--blush); flex-shrink:0; min-width:60px; }
.log-msg  { color:var(--text); opacity:0.8; }
.log-error .log-msg { color:#ff6b6b; }

/* upcoming */
.ev-item { padding:0.6rem 0; border-bottom:1px solid rgba(255,61,110,0.07); display:flex; gap:1rem; align-items:flex-start; }
.ev-item:last-child { border-bottom:none; }
.ev-time  { font-size:0.72rem; color:var(--gold); flex-shrink:0; min-width:85px; }
.ev-label { font-size:0.78rem; color:var(--sub); }

/* sent */
.sent-item { padding:0.5rem 0; border-bottom:1px solid rgba(255,61,110,0.07); }
.sent-item:last-child { border-bottom:none; }
.sent-ts  { font-size:0.65rem; color:var(--dim); }
.sent-msg { font-size:0.78rem; color:var(--text); opacity:0.85; margin-top:0.2rem; }

/* test btn */
.btn {
  display:inline-block; padding:0.6rem 1.25rem; border-radius:0.5rem;
  font-family:'Syne',sans-serif; font-weight:700; font-size:0.8rem;
  cursor:pointer; border:none; transition:opacity 0.2s;
}
.btn:hover { opacity:0.85; }
.btn-rose   { background:var(--rose); color:white; }
.btn-outline { background:transparent; border:1px solid var(--border); color:var(--blush); }
.btn-row    { display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:1rem; }

/* countdown */
.cd { display:flex; gap:0.5rem; margin-top:0.5rem; }
.cd-unit { text-align:center; flex:1; background:rgba(255,61,110,0.07); border-radius:0.5rem; padding:0.75rem 0.5rem; }
.cd-val  { font-family:'Syne',sans-serif; font-weight:800; font-size:1.5rem; color:var(--rose); }
.cd-lbl  { font-size:0.6rem; color:var(--dim); text-transform:uppercase; letter-spacing:0.1em; }

/* section label */
.slabel { font-size:0.65rem; text-transform:uppercase; letter-spacing:0.18em; color:var(--dim); margin:1.5rem 0 0.75rem; display:flex; align-items:center; gap:0.5rem; }
.slabel::after { content:''; flex:1; height:1px; background:var(--border); }

/* msg input */
.msg-row { display:flex; gap:0.5rem; margin-top:0.75rem; }
.msg-input { flex:1; background:#07010d; border:1px solid var(--border); border-radius:0.5rem; padding:0.6rem 0.85rem; color:var(--text); font-family:'DM Mono',monospace; font-size:0.8rem; outline:none; }
.msg-input:focus { border-color:rgba(255,61,110,0.4); }

/* status badge */
.status-connected { color:var(--green); }
.status-qr_ready  { color:var(--gold); }
.status-starting  { color:var(--blush); }
.status-disconnected,.status-error { color:#ff6b6b; }

@media(max-width:600px) {
  .grid2,.grid3 { grid-template-columns:1fr; }
  .clock { font-size:2rem; }
}
</style>
</head>
<body>
<div class="wrap">

  <!-- TOP BAR -->
  <div class="topbar">
    <div class="topbar-brand">BIRTHDAY<span>.BOT</span></div>
    <div style="display:flex;gap:0.5rem;align-items:center">
      <div class="pill" id="status-pill">
        <div class="dot red" id="status-dot"></div>
        <span id="status-text">Loading...</span>
      </div>
    </div>
  </div>

  <!-- HERO / QR -->
  <div class="hero" id="hero-section">
    <div class="hero-eyebrow">💌 Birthday Automation Active</div>
    <h1>Her birthday.<br><em>Sent with love.</em></h1>
    <div class="hero-sub">Bot running 24/7 on Railway — all messages scheduled</div>
    <div class="clock" id="clock">--:--:--</div>
    <div class="clock-label" id="clock-label">Loading timezone...</div>

    <!-- QR shows here when not connected -->
    <div id="qr-section" style="display:none;margin-top:1.5rem">
      <div style="color:var(--gold);font-size:0.85rem;margin-bottom:1rem">📱 Scan to connect WhatsApp</div>
      <div class="qr-wrap"><img id="qr-img" src="" alt="QR Code"/></div>
      <div class="qr-hint">WhatsApp → ··· → Linked Devices → Link a Device</div>
    </div>

    <!-- Countdown -->
    <div id="cd-section" style="margin-top:1.5rem;display:none">
      <div style="font-size:0.7rem;color:var(--dim);text-transform:uppercase;letter-spacing:0.15em;margin-bottom:0.5rem">Until Midnight</div>
      <div class="cd">
        <div class="cd-unit"><div class="cd-val" id="cd-h">00</div><div class="cd-lbl">hours</div></div>
        <div class="cd-unit"><div class="cd-val" id="cd-m">00</div><div class="cd-lbl">mins</div></div>
        <div class="cd-unit"><div class="cd-val" id="cd-s">00</div><div class="cd-lbl">secs</div></div>
      </div>
    </div>
  </div>

  <!-- STATS -->
  <div class="grid3">
    <div class="card">
      <div class="card-label">Messages Sent</div>
      <div class="card-val" id="stat-sent">—</div>
      <div class="card-sub">since start</div>
    </div>
    <div class="card">
      <div class="card-label">Media Sent</div>
      <div class="card-val" id="stat-media">—</div>
      <div class="card-sub">photos & videos</div>
    </div>
    <div class="card">
      <div class="card-label">Errors</div>
      <div class="card-val" id="stat-errors">—</div>
      <div class="card-sub">send failures</div>
    </div>
  </div>

  <!-- UPCOMING / RECENT -->
  <div class="grid2">
    <div class="card">
      <div class="card-label">Upcoming Events</div>
      <div id="upcoming-list"><div style="color:var(--dim);font-size:0.78rem">Loading...</div></div>
    </div>
    <div class="card">
      <div class="card-label">Recently Sent</div>
      <div id="recent-list"><div style="color:var(--dim);font-size:0.78rem">Nothing sent yet</div></div>
    </div>
  </div>

  <!-- TEST CONTROLS -->
  <div class="slabel">Test Controls</div>
  <div class="card">
    <div class="card-label">Send Test Message</div>
    <div class="btn-row">
      <button class="btn btn-rose" onclick="sendTest()">🧪 Send Test to Her</button>
      <button class="btn btn-outline" onclick="sendReason(0)">💌 Send Reason #1</button>
      <button class="btn btn-outline" onclick="sendReason(98)">💌 Send Reason #99</button>
    </div>
    <div class="msg-row" style="margin-top:1rem">
      <input class="msg-input" id="custom-msg" placeholder="Type a custom message to send her..." />
      <button class="btn btn-rose" onclick="sendCustom()">Send</button>
    </div>
    <div id="test-result" style="font-size:0.75rem;color:var(--green);margin-top:0.5rem;display:none"></div>
  </div>

  <!-- LIVE LOGS -->
  <div class="slabel">Live Logs</div>
  <div class="log-box" id="log-box">
    <div style="color:var(--dim)">Loading logs...</div>
  </div>

</div>

<script>
const PW = '${pw}';
const API = (path) => PW ? path + (path.includes('?') ? '&' : '?') + 'pw=' + PW : path;

function pad(n) { return String(n).padStart(2,'0'); }

// ── Clock ──
function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent =
    pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

  // Countdown to midnight
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate()+1);
  tomorrow.setHours(0,0,0,0);
  const diff = tomorrow - now;
  const h = Math.floor(diff/3600000);
  const m = Math.floor((diff%3600000)/60000);
  const s = Math.floor((diff%60000)/1000);
  document.getElementById('cd-h').textContent = pad(h);
  document.getElementById('cd-m').textContent = pad(m);
  document.getElementById('cd-s').textContent = pad(s);
}
updateClock();
setInterval(updateClock, 1000);

// ── Fetch state ──
async function fetchState() {
  try {
    const res = await fetch(API('/api/state'));
    if (!res.ok) return;
    const d = await res.json();

    // Status pill
    const dot  = document.getElementById('status-dot');
    const txt  = document.getElementById('status-text');
    dot.className = 'dot ' + (d.status === 'connected' ? 'green' : d.status === 'qr_ready' ? 'amber' : 'red');
    txt.textContent = d.status.replace('_',' ').toUpperCase();

    // QR
    const qrSec = document.getElementById('qr-section');
    const qrImg = document.getElementById('qr-img');
    if (d.status === 'qr_ready' && d.qrDataUrl) {
      qrSec.style.display = 'block';
      qrImg.src = d.qrDataUrl;
    } else {
      qrSec.style.display = 'none';
    }

    // Countdown
    document.getElementById('cd-section').style.display = d.status === 'connected' ? 'block' : 'none';

    // Stats
    document.getElementById('stat-sent').textContent   = d.stats?.totalSent ?? '—';
    document.getElementById('stat-media').textContent  = d.stats?.totalMedia ?? '—';
    document.getElementById('stat-errors').textContent = d.stats?.totalErrors ?? '—';

    // Upcoming
    const ul = document.getElementById('upcoming-list');
    if (d.nextEvents?.length) {
      ul.innerHTML = d.nextEvents.map(e => {
        const t = new Date(e.time);
        const timeStr = pad(t.getHours())+':'+pad(t.getMinutes());
        return '<div class="ev-item"><div class="ev-time">'+timeStr+'</div><div class="ev-label">'+e.label+'</div></div>';
      }).join('');
    } else {
      ul.innerHTML = '<div style="color:var(--dim);font-size:0.78rem">No upcoming events (scheduler not started yet)</div>';
    }

    // Recent sent
    const rl = document.getElementById('recent-list');
    if (d.recentMessages?.length) {
      rl.innerHTML = [...d.recentMessages].reverse().map(m => {
        const t = new Date(m.ts);
        return '<div class="sent-item"><div class="sent-ts">'+pad(t.getHours())+':'+pad(t.getMinutes())+'</div><div class="sent-msg">'+m.preview+'</div></div>';
      }).join('');
    } else {
      rl.innerHTML = '<div style="color:var(--dim);font-size:0.78rem">Nothing sent yet</div>';
    }
  } catch(e) {
    console.error(e);
  }
}

// ── Fetch logs ──
async function fetchLogs() {
  try {
    const res = await fetch(API('/api/logs?n=60'));
    if (!res.ok) return;
    const logs = await res.json();
    const box = document.getElementById('log-box');
    box.innerHTML = [...logs].reverse().map(l => {
      const isErr = l.level === 'ERROR';
      return '<div class="log-line'+(isErr?' log-error':'')+'"><span class="log-ts">'+l.ts.split('T')[1].split('.')[0]+'</span><span class="log-tag">['+l.tag+']</span><span class="log-msg">'+l.msg+'</span></div>';
    }).join('');
  } catch(e) {}
}

// ── Test actions ──
// reasons loaded server-side

async function sendTest() {
  showResult('Sending...');
  const res = await fetch(API('/api/test'), { method:'POST', headers:{'Content-Type':'application/json'}, body:'{}' });
  const d = await res.json();
  showResult(d.ok ? '✅ Test sent!' : '❌ ' + d.error);
}

async function sendReason(idx) {
  showResult('Sending...');
  const msgs = ["1. Your smile lights up every room you walk into 🌟","2. The way you laugh at your own jokes before finishing them 😂","3. Your incredible kindness to everyone around you 💝","4. How you make every ordinary moment feel magical ✨","5. Your strength when things get tough 💪","6. The warmth in your eyes when you're happy 👀","7. The way you care about people so deeply ❤️","8. Your beautiful, unique way of seeing the world 🌍","9. How you remember the little things that matter 🌸","10. Your passion for everything you love 🔥","11. The sound of your voice — my favorite sound 🎵","12. How you make me want to be a better person every day 🌱","13. Your silly dance moves when no one's watching 💃","14. The courage you show, even when you're scared 🦁","15. How you light up when talking about things you love 💡","16. Your random, wonderful thoughts at 2 AM 🌙","17. The way you hug — like you really mean it 🤗","18. Your ability to find beauty in small things 🌺","19. How patient you are with me 😇","20. Your honesty, even when it's hard 🪞","21. The way your face scrunches when you're thinking 🤔","22. How you make every place feel like home 🏠","23. Your stubborn commitment to doing what's right ⚖️","24. The sparkle in your eyes when you're excited ✨","25. How you forgive so gracefully 🕊️","26. Your taste in music that always matches the mood 🎶","27. The way you say my name 🥰","28. Your perfectly imperfect way of doing things 🌈","29. How you show up for people you love 💼","30. Your curiosity about everything 🔍","31. The way you handle tough days with grace 🌊","32. Your generous heart that gives without expecting 🎁","33. How your presence makes everything better 🌤️","34. The warmth of your smile first thing in the morning ☀️","35. Your ability to make anyone feel welcome 🤝","36. How fiercely you protect those you love 🛡️","37. Your sense of humor that catches me off guard every time 😄","38. The way you roll your eyes (even that I love) 😏","39. How you turn ordinary days into memories 📸","40. Your ambition and drive that inspires me 🚀","41. The way you get excited about your favorite things 🎉","42. How you never give up, even when it's hard 🏆","43. Your soft side that you only show to those you trust 🦋","44. The way you smell — like home and happiness 🌸","45. How you make me feel seen and understood 👁️","46. Your creativity that surprises me constantly 🎨","47. The way you overthink things (it shows how much you care) 💭","48. How you've grown and evolved — I've watched and I'm in awe 🌻","49. Your voice when you sing along to songs 🎤","50. The way you hold my hand — like you won't let go 🤝","51. How you make everything fun, even the boring stuff 🎲","52. Your intelligence — it amazes me every day 🧠","53. The way you blush when you get a compliment 🌹","54. How you love animals and they love you back 🐾","55. Your kindness to strangers 🌍","56. The way you get lost in a good story 📖","57. How your eyes tell stories your words don't 👁️","58. Your ability to make difficult things look easy 💫","59. The way you comfort people in pain 🤍","60. How you handle change so gracefully 🌊","61. Your morning energy (even when I don't have any) ☕","62. The way you dress — effortlessly beautiful every time 👗","63. How food tastes better when I share it with you 🍽️","64. Your way of calming me down when I'm stressed 🧘","65. The way you dream big and believe it can happen 🌠","66. How you remember birthdays, anniversaries, little dates 📅","67. Your voice on the phone — the first thing I want to hear 📞","68. The way you get competitive in the cutest way 🏅","69. How you talk about your dreams with fire in your eyes 🔥","70. Your loyalty — once you love someone, it's forever 💎","71. The way you say sorry — genuinely, from the heart 💙","72. How you find silver linings in every storm 🌈","73. Your warmth that reaches people from across the room 🕯️","74. The way you pick me up when I'm feeling low 🫂","75. How you make me laugh harder than anyone else 😂","76. Your quiet confidence — you don't need to announce it 👑","77. The way your face softens when you're around kids 👶","78. How you listen — really, truly listen 👂","79. Your ability to keep secrets and be trusted 🔐","80. The way you celebrate other people's wins 🎊","81. How you take care of yourself — it shows self-love 💆","82. Your taste in movies — always just right 🎬","83. The way you love deeply and completely 💗","84. How you make the world a better place just by being in it 🌎","85. Your ability to start over after falling 🌱","86. The way you find humor in hard situations 😄","87. How you trust your instincts — and they're always right 🧭","88. Your wild, wonderful imagination 💭","89. The way you look when you're focused on something 🎯","90. How you believe in me even when I don't 🙏","91. Your handwriting — it's so perfectly you ✍️","92. The way you decorate your space — it shows who you are 🏡","93. How you make time for the people who matter 🕰️","94. Your sensitivity — it's a superpower, not a weakness 💎","95. The way you grow from every experience 🌿","96. How you fight for what you believe in ⚡","97. Your beautiful, complicated, wonderful mind 🧠","98. The way you make me feel like the luckiest person alive 🍀","99. Everything you are, everything you've been, everything you'll become — I love all of it. Happy Birthday, my love! 🎂❤️🎉"];
  const msg  = msgs[idx] || 'Reason ' + idx;
  const res  = await fetch(API('/api/send'), { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({message: msg}) });
  const d = await res.json();
  showResult(d.ok ? '✅ Sent reason #'+(idx+1) : '❌ ' + d.error);
}

async function sendCustom() {
  const msg = document.getElementById('custom-msg').value.trim();
  if (!msg) return;
  showResult('Sending...');
  const res = await fetch(API('/api/send'), { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({message: msg}) });
  const d = await res.json();
  if (d.ok) { showResult('✅ Sent!'); document.getElementById('custom-msg').value = ''; }
  else showResult('❌ ' + d.error);
}

function showResult(msg) {
  const el = document.getElementById('test-result');
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => el.style.display = 'none', 4000);
}

// ── Poll ──
fetchState();
fetchLogs();
setInterval(fetchState, 5000);
setInterval(fetchLogs, 8000);
</script>
</body>
</html>`;
}

// ─── Start server ─────────────────────────────────────────────────────────
function start() {
  app.listen(config.port, () => {
    logger.info('HTTP', `Server running on port ${config.port}`);
    logger.info('HTTP', `Dashboard: http://localhost:${config.port}/?pw=${config.adminPassword}`);
    startKeepAlive();
  });
}

module.exports = { start };
