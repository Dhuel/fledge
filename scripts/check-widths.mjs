// Opens every design page at a desktop width and at a phone width, and fails if one scrolls sideways.
// This is one of the standards in 01_Design/process/working-rules.html.
//
//   node scripts/check-widths.mjs            every tracked page under 01_Design and 00_Process
//   node scripts/check-widths.mjs a.html     the pages named
//
// It needs Chrome, Chromium or Edge. Set CHROME_PATH to name one that is not in its usual place.
// No page is sent anywhere: a server on this computer hands the pages to the browser.
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

export const WIDTHS = [1440, 390];

// What is wrong in a set of measurements. `expected` lists the pages that must each appear at every width.
export function widthProblems(results, expected = null) {
  const problems = [];
  for (const r of results) {
    if (r.error) problems.push(`${r.page} at ${r.width} pixels: ${r.error}`);
    else if (r.scrollWidth > r.clientWidth + 1) problems.push(`${r.page} scrolls sideways at ${r.width} pixels: it is ${r.scrollWidth} pixels wide in a ${r.clientWidth} pixel screen`);
  }
  for (const page of expected ?? []) {
    for (const width of WIDTHS) {
      if (!results.some((r) => r.page === page && r.width === width)) problems.push(`${page} was not opened at ${width} pixels`);
    }
  }
  return problems;
}

// The browser to use: the one named in CHROME_PATH, or the first found in a usual place.
export function findBrowser(env, platform, exists = existsSync) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  const places = platform === 'win32'
    ? [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((base) => [
      join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ])
    : platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return places.find((p) => exists(p)) ?? null;
}

// A page that opens each design page in a frame of each width and writes down how wide it turned out.
export function wrapperPage(pages, widths) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Widths</title></head><body><pre id="widths"></pre><script>
const pages = ${JSON.stringify(pages)}, widths = ${JSON.stringify(widths)}, out = [];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  for (const page of pages) for (const width of widths) {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'border:0;height:900px;width:' + width + 'px';
    const loaded = new Promise((done) => { frame.onload = () => done(true); setTimeout(() => done(false), 8000); });
    frame.src = '/' + page;
    document.body.appendChild(frame);
    if (!(await loaded)) { out.push({ page, width, error: 'did not load' }); frame.remove(); continue; }
    await wait(150);
    const doc = frame.contentDocument;
    doc.querySelectorAll('details').forEach((d) => { d.open = true; });
    await wait(50);
    out.push({ page, width, scrollWidth: doc.documentElement.scrollWidth, clientWidth: doc.documentElement.clientWidth });
    frame.remove();
  }
  document.getElementById('widths').textContent = '@@WIDTHS' + JSON.stringify(out) + 'WIDTHS@@';
})();
</script></body></html>`;
}

// The measurements, read from what the browser printed. Null when they are not there.
export function readResult(text) {
  const m = text.match(/@@WIDTHS(\[[\s\S]*?\])WIDTHS@@/);
  if (!m) return null;
  return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

function serve(root, pages) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path === '/__widths.html') { res.writeHead(200, { 'content-type': TYPES['.html'] }); res.end(wrapperPage(pages, WIDTHS)); return; }
    const file = normalize(join(root, path));
    if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

export function dumpDom(browser, url) {
  return new Promise((done, fail) => {
    const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--window-size=1600,1000', '--virtual-time-budget=120000', '--dump-dom', url];
    const child = spawn(browser, args, { stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    const timer = setTimeout(() => { child.kill(); fail(new Error('the browser took longer than two minutes')); }, 120000);
    child.stdout.on('data', (chunk) => { out += chunk; });
    child.on('error', (e) => { clearTimeout(timer); fail(e); });
    child.on('close', () => { clearTimeout(timer); done(out); });
  });
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const named = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const pages = (named.length ? named : execFileSync('git', ['ls-files', '01_Design', '00_Process'], { encoding: 'utf8' }).split('\n'))
    .map((s) => s.trim().replace(/\\/g, '/')).filter((f) => /\.html$/i.test(f));
  const browser = findBrowser(process.env, process.platform);
  if (!browser) {
    console.error('Width check: no Chrome, Chromium or Edge was found. Install one, or set CHROME_PATH.');
    process.exit(1);
  }
  const server = await serve(resolve('.'), pages);
  let results = null;
  try {
    results = readResult(await dumpDom(browser, `http://127.0.0.1:${server.address().port}/__widths.html`));
  } catch (e) {
    console.error(`Width check: ${e.message}.`);
  } finally {
    server.close();
  }
  if (!results) { console.error('Width check: the browser gave no measurements.'); process.exit(1); }
  const problems = widthProblems(results, pages);
  for (const p of problems) console.error(p);
  if (problems.length) { console.error(`Width check failed: ${problems.length} problem(s).`); process.exit(1); }
  console.log(`Width check passed: ${pages.length} page(s) at ${WIDTHS.join(' and ')} pixels.`);
}
