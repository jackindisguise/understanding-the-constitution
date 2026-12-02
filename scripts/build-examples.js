// Renders the example card screenshots (docs/images/*.png) from templates/ and data/records.json, using headless Edge/Chrome.
// Each card is drawn inside a mock Anki window or phone screen (scripts/anki-frame.js), and its front and back are
// joined into one picture with an arrow between them (scripts/pair-frame.js). The browser is driven over the DevTools
// protocol, so the card's own script runs and phone shots get mobile and touch emulation.
// Run `npm run build` first (it writes data/records.json).
// Usage: node scripts/build-examples.js
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ankiFrame } from './anki-frame.js';
import { pairFrame } from './pair-frame.js';

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const browser = BROWSERS.find((b) => fs.existsSync(b));
if (!browser) throw new Error('No Edge or Chrome found');

// [picture name, note ID, card template, width, height, phone?]. Each makes a front and a back, joined into docs/images/<name>.png.
const EXAMPLES = [
  ['clause-to-summary', 'a1s8c3', 'clause-to-summary', 1280, 720],
  ['summary-to-clause', 'a1s8c3', 'summary-to-clause', 1280, 720],
  ['amendment', 'am1', 'clause-to-summary', 1280, 720],
  ['amended', 'a1s3c1', 'clause-to-summary', 1280, 720],
  ['phone-clause', 'a1s8c3', 'clause-to-summary', 390, 844, true],
  ['phone-amended', 'a1s3c1', 'summary-to-clause', 390, 844, true],
];

const records = Object.fromEntries(JSON.parse(fs.readFileSync('data/records.json', 'utf8')).map((r) => [r.ID, r]));
const css = fs.readFileSync('templates/style.css', 'utf8');

const card = (id, folder, side) => {
  const f = records[id];
  if (!f) throw new Error(`No note ${id}`);
  const body = fs.readFileSync(`templates/${folder}/${side}.html`, 'utf8')
    .replace(/\{\{#([^}]+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, k, inner) => (f[k] ? inner : ''))
    .replace(/\{\{([^}#/]+)\}\}/g, (_, k) => f[k] ?? '');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><body class="card"><div id="qa">${body}</div>`;
};

// Minimal DevTools protocol client over Node's built-in WebSocket.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const startBrowser = async () => {
  const port = 9334;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'constitution-understanding-shots-'));
  const proc = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(200); }
  }
  const page = targets?.find((t) => t.type === 'page');
  if (!page) { proc.kill(); throw new Error('Could not connect to the browser'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { pending.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const close = async () => {
    ws.close();
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await exited;
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a leftover temp profile is harmless */ }
  };
  return { send, close };
};

const WORK = 'build/examples';
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync('docs/images', { recursive: true });
const cdp = await startBrowser();
// Screenshot of a page, with or without phone emulation.
const capture = async (page, out, { width, height }, mobile) => {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await cdp.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await cdp.send('Page.enable');
  await cdp.send('Page.navigate', { url: pathToFileURL(path.resolve(page)).href });
  await sleep(1500);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
};

try {
  for (const [name, id, folder, w, h, isPhone = false] of EXAMPLES) {
    let size;
    for (const side of ['front', 'back']) {
      fs.writeFileSync(`${WORK}/${name}-${side}.html`, card(id, folder, side));
      const frame = ankiFrame(`${name}-${side}.html`, { side, isPhone, w, h });
      fs.writeFileSync(`${WORK}/${name}-${side}-frame.html`, frame.html);
      await capture(`${WORK}/${name}-${side}-frame.html`, `${WORK}/${name}-${side}.png`, frame, isPhone);
      size = frame;
    }
    const pair = pairFrame(`${name}-front.png`, `${name}-back.png`, { w: size.width, h: size.height, isPhone });
    fs.writeFileSync(`${WORK}/${name}-pair.html`, pair.html);
    await capture(`${WORK}/${name}-pair.html`, `docs/images/${name}.png`, pair, false);
    console.log('wrote', `docs/images/${name}.png`);
  }
} finally {
  await cdp.close();
}
