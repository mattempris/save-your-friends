// Serves the game, and keeps the shared leaderboards.
// Run:  node serve.js            (port 8080)
//       node serve.js 9000       (another port)
// Stop: Ctrl+C
//
// Leaderboards are saved to scores.json in the data folder:
//   DATA_DIR, or the Railway volume (RAILWAY_VOLUME_MOUNT_PATH), or ./data when run locally.
// API:
//   GET  /api/scores            -> { "1": [...], "2": [...], ... }   top 10 per level
//   POST /api/scores/<level>    body { name, time, char, id }  -> { list: [...], rank }
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = __dirname;
const port = Number(process.argv[2] || process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};
// Only the game's own files are served.
const ALLOWED = new Set(['.html', '.js', '.css', '.png', '.svg', '.ico']);

// ---------------- leaderboards ----------------
const LEVELS = [1, 2, 3, 4, 5];
const MAX = 10;
const CHARS = new Set(['dog', 'girl', 'cat', 'pigeon', 'fish', 'potatoG', 'potatoP', 'potatoO']);
const dataDir = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(root, 'data');
const dataFile = path.join(dataDir, 'scores.json');

function loadScores() {
  const out = {};
  for (const lv of LEVELS) out[lv] = [];
  try {
    const raw = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    for (const lv of LEVELS) if (Array.isArray(raw[lv])) out[lv] = raw[lv];
  } catch (e) {
    if (e.code !== 'ENOENT') console.error('Could not read ' + dataFile + ': ' + e.message);
  }
  return out;
}
const scores = loadScores();

function saveScores() {
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    const tmp = dataFile + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(scores));
    fs.renameSync(tmp, dataFile); // atomic replace, so a crash never leaves half a file
  } catch (e) {
    console.error('Could not save scores: ' + e.message);
  }
}

function cleanEntry(b) {
  if (!b || typeof b !== 'object') return null;
  const name = typeof b.name === 'string' ? b.name.toUpperCase() : '';
  const time = Number(b.time);
  if (!/^[A-Z]{1,3}$/.test(name)) return null;
  if (!isFinite(time) || time < 0 || time > 99 * 60) return null;
  const char = CHARS.has(b.char) ? b.char : null;
  const id = typeof b.id === 'string' && /^[a-z0-9]{6,24}$/.test(b.id) ? b.id : Math.random().toString(36).slice(2, 12);
  return { name, time: Math.round(time * 100) / 100, char, id, date: Date.now() };
}

// A light limit so one device can't flood the boards: 20 new scores a minute per address.
const recent = new Map();
function allowed(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter((t) => now - t < 60000);
  if (list.length >= 20) return false;
  list.push(now);
  recent.set(ip, list);
  if (recent.size > 5000) recent.clear();
  return true;
}

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function handleApi(req, res, rel) {
  if (rel === '/api/scores' && req.method === 'GET') return sendJson(res, 200, scores);
  const m = /^\/api\/scores\/([1-5])$/.exec(rel);
  if (!m) return sendJson(res, 404, { error: 'not found' });
  const lv = Number(m[1]);
  if (req.method === 'GET') return sendJson(res, 200, scores[lv]);
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method not allowed' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (!allowed(ip)) return sendJson(res, 429, { error: 'too many scores, slow down' });
  let body = '';
  req.on('data', (c) => {
    body += c;
    if (body.length > 2000) req.destroy();
  });
  req.on('end', () => {
    let entry;
    try {
      entry = cleanEntry(JSON.parse(body));
    } catch (e) {
      entry = null;
    }
    if (!entry) return sendJson(res, 400, { error: 'bad score' });
    const list = scores[lv];
    if (!list.some((e) => e.id === entry.id)) {
      list.push(entry);
      list.sort((a, b) => a.time - b.time || a.date - b.date);
      scores[lv] = list.slice(0, MAX);
      saveScores();
    }
    sendJson(res, 200, { list: scores[lv], rank: scores[lv].findIndex((e) => e.id === entry.id) });
  });
}

// ---------------- web server ----------------
const server = http.createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (rel.startsWith('/api/')) return handleApi(req, res, rel);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    return res.end();
  }
  if (rel === '/') rel = '/index.html';
  const file = path.join(root, rel);
  const inside = path.relative(root, file);
  if (inside.startsWith('..') || path.isAbsolute(inside) || path.basename(file) === 'serve.js' || inside.split(path.sep)[0] === 'data' || !ALLOWED.has(path.extname(file))) {
    res.writeHead(404);
    return res.end('not found');
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${port} is in use. Try: node serve.js ${port + 1}`);
  else console.error(e.message);
  process.exit(1);
});

server.listen(port, '0.0.0.0', () => {
  const lan = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) lan.push(a.address);
  console.log('Save Your Friends is being served.');
  console.log(`  On this computer:  http://localhost:${port}/`);
  for (const ip of lan) console.log(`  On your network:   http://${ip}:${port}/`);
  console.log('  Leaderboards saved in: ' + dataFile);
  console.log('Open the network address on the tablet. It must be on the same Wi-Fi. Press Ctrl+C to stop.');
});

// Railway sends SIGTERM to the old server when a new deploy goes live.
// Stop cleanly (exit code 0) so the hand-over is not reported as a crash.
// Scores are written synchronously, so nothing is lost by exiting here.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
