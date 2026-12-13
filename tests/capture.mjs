// Screenshot capture for LANTERN LAGOON.
// Serves game/ locally, opens each showcase scene (?shot=…&seed=18966)
// in headless Chrome at 1280x800, waits for the replay to reach its
// checkpoint, then saves a JPEG and prints the replay's own stats.
// Usage: node tests/capture.mjs [shot ...]   (default: all four)

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const repoRoot = new URL('../', import.meta.url).pathname;
const gameRoot = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
const PORT = 8799;
const CDP_PORT = 9341;
const MAX_BYTES = 256 * 1024;

const ALL_SHOTS = [
  { scene: 'cover', file: '1-cover.jpg' },
  { scene: 'landed', file: '2-landed.jpg' },
  { scene: 'shop', file: '3-shop.jpg' },
  { scene: 'ledger', file: '4-ledger.jpg' },
];
const wanted = process.argv.slice(2);
const shots = wanted.length ? ALL_SHOTS.filter((s) => wanted.includes(s.scene)) : ALL_SHOTS;
if (shots.length === 0) {
  console.error('no matching shots; choose from: cover landed shop ledger');
  process.exit(1);
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const rel = normalize(decodeURIComponent(url.pathname)).replace(/^[/.]+/, '');
  const full = join(gameRoot, rel === '' ? 'index.html' : rel);
  try {
    if (!statSync(full).isFile()) throw new Error('not found');
    res.writeHead(200, { 'content-type': TYPES[extname(full)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(full));
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const chrome = spawn(process.env.CHROME_BIN || '/home/hatch/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome', [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-debugging-port=' + CDP_PORT,
  '--window-size=1280,800',
  '--hide-scrollbars',
  'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

async function fetchJson(path, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch('http://127.0.0.1:' + CDP_PORT + path);
      if (res.ok) return await res.json();
    } catch { /* chrome still starting */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('CDP endpoint never came up: ' + path);
}

const version = await fetchJson('/json/version');
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));

let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
});

function send(method, params = {}, sessionId) {
  const id = nextId++;
  const payload = { id, method, params };
  if (sessionId) payload.sessionId = sessionId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify(payload));
  });
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (result.exceptionDetails) {
    throw new Error('page evaluate failed: ' + JSON.stringify(result.exceptionDetails).slice(0, 500));
  }
  return result.result ? result.result.value : undefined;
}

async function captureScene({ scene, file }) {
  const url = 'http://127.0.0.1:' + PORT + '/?shot=' + scene + '&seed=18966';
  await send('Page.navigate', { url }, sessionId);
  const start = Date.now();
  let stats = null;
  while (Date.now() - start < 120000) {
    await new Promise((r) => setTimeout(r, 500));
    const value = await evaluate('window.__LANTERN_SHOT__ && window.__LANTERN_SHOT__.ready ? JSON.stringify(window.__LANTERN_SHOT__) : null');
    if (value) { stats = JSON.parse(value); break; }
  }
  if (!stats) throw new Error('scene ' + scene + ' never reported ready');
  await new Promise((r) => setTimeout(r, 350));

  for (const quality of [88, 80, 72, 64]) {
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false }, sessionId);
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length <= MAX_BYTES || quality === 64) {
      mkdirSync(shotsDir, { recursive: true });
      writeFileSync(join(shotsDir, file), bytes);
      console.log('SHOT ' + scene + ' -> ' + file + ' (' + bytes.length + ' bytes, quality ' + quality + ')');
      console.log('  stats: ' + JSON.stringify(stats));
      if (bytes.length > MAX_BYTES) console.log('  WARNING: over the 256 KiB cap');
      return bytes.length;
    }
  }
  return 0;
}

let failures = 0;
for (const shot of shots) {
  try {
    await captureScene(shot);
  } catch (err) {
    failures += 1;
    console.error('FAILED ' + shot.scene + ': ' + err.message);
  }
}

ws.close();
chrome.kill('SIGTERM');
server.close();
process.exit(failures > 0 ? 1 : 0);
