// Запуск Chromium для сборки PDF и проверок
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, extname, resolve } from 'node:path'; import { createServer } from 'node:http';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
export async function serve(root) {
  const base = resolve(root);
  const s = createServer((q, r) => { let p = resolve(join(base, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!p.startsWith(base)) { r.writeHead(403).end(); return; } if (q.url.split('?')[0].endsWith('/')) p = join(p, 'index.html'); try { const b = readFileSync(p); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() };
}
export async function chrome() {
  const dir = mkdtempSync(join(tmpdir(), 'chr-'));
  const p = spawn('chromium', ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const root = await new Promise((r) => { let b = ''; p.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
  const port = new URL(root).port;
  async function page(url, { width = 1280, height = 900, scale = 1 } = {}) {
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
    let n = 0; const wait = {}, errors = []; let loaded;
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d); else if (d.method === 'Page.loadEventFired') loaded?.(); else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' ')); else if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) errors.push(d.params.response.status + ' ' + d.params.response.url); };
    const cdp = (method, params = {}) => new Promise((ok, no) => { wait[++n] = (d) => (d.error ? no(new Error(d.error.message)) : ok(d.result)); ws.send(JSON.stringify({ id: n, method, params })); });
    await Promise.all(['Runtime.enable', 'Page.enable', 'Network.enable'].map((x) => cdp(x)));
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 700 });
    const go = async (u) => { const l = new Promise((r) => (loaded = r)); await cdp('Page.navigate', { url: u }); await l; await run('document.fonts.ready.then(()=>1)'); await new Promise((r) => setTimeout(r, 300)); };
    const run = async (js) => { const r = await cdp('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const shot = async (full = false) => { const o = { format: 'png' }; if (full) { const { cssContentSize: c } = await cdp('Page.getLayoutMetrics'); o.captureBeyondViewport = true; o.clip = { x: 0, y: 0, width: c.width, height: c.height, scale: 1 }; } return Buffer.from((await cdp('Page.captureScreenshot', o)).data, 'base64'); };
    const pdf = async () => Buffer.from((await cdp('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false })).data, 'base64');
    await go(url);
    return { cdp, go, run, shot, pdf, errors, close: () => ws.close() };
  }
  return { page, close: async () => { const e = new Promise((r) => p.once('exit', r)); p.kill(); await e; try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {} } };
}
