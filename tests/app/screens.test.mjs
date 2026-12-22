// The sign-in screens, as the built app draws them. Run `npm run build` first, then `npm run test:app`.
// Acceptance test T14 from 02_Specification/sign-in.md: each screen is opened in a browser at 1440 and 390 pixels.
// It needs Chrome, Chromium or Edge, like the width check. Nothing is sent anywhere but this computer.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { startApp, visibleText } from '../helpers/app.mjs';
import { checkText } from '../../scripts/check-text.mjs';
import { dumpDom, findBrowser, WIDTHS } from '../../scripts/check-widths.mjs';

const NAME = 'Test Person Screens';
const HOUSEHOLD = 'Test Household Screens';
const REFUSED = 'screens.refused@test.example';
const UNVERIFIED = 'screens.unverified@test.example';

// Each screen, the drawing it was built from, and what stands in each dashed box of that drawing.
const SCREENS = [
  { id: 'sign-in', source: 'SignIn', values: {} },
  { id: 'welcome-new', source: 'Welcome', values: { 'name from Google': NAME } },
  { id: 'welcome-join', source: 'Invite', values: { 'name from Google': NAME, 'household name': HOUSEHOLD } },
  { id: 'not-invited', source: 'Refused', values: { 'email from Google': REFUSED } },
  { id: 'not-verified', source: 'Unverified', values: { 'email from Google': UNVERIFIED } },
  { id: 'home', source: null, values: {} },
];

let app = null;
let failure = null;
const pages = {};
let measured = null;

// The words of a drawing, with the product name in place and each dashed box filled.
function drawingText(source, values) {
  const file = readFileSync(`scripts/design/sources/${source}.dc.html`, 'utf8');
  let text = visibleText(file.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]).replace(/Growth Rings/g, 'Fledge');
  for (const [box, value] of Object.entries(values)) text = text.replace(box, value);
  return text;
}

const bodyOf = (html) => html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';
const squeeze = (text) => text.replace(/\s+/g, '');

// A page that opens each screen in a frame of each width, and writes down what it measures there.
function measuringPage(ids) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Screens</title></head><body><pre id="out"></pre><script>
const ids = ${JSON.stringify(ids)}, widths = ${JSON.stringify(WIDTHS)}, out = [];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  for (const id of ids) for (const width of widths) {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'border:0;height:900px;width:' + width + 'px';
    const loaded = new Promise((done) => { frame.onload = () => done(true); setTimeout(() => done(false), 8000); });
    frame.src = '/snapshot/' + id + '.html';
    document.body.appendChild(frame);
    if (!(await loaded)) { out.push({ id, width, error: 'did not load' }); frame.remove(); continue; }
    await wait(300);
    const doc = frame.contentDocument, view = frame.contentWindow;
    const controls = [...doc.querySelectorAll('a, button')].map((el) => {
      const box = el.getBoundingClientRect(), style = view.getComputedStyle(el);
      const filled = style.borderTopWidth !== '0px' || !/rgba\\(0, 0, 0, 0\\)|transparent/.test(style.backgroundColor);
      return { text: el.textContent.trim(), height: box.height, width: box.width, filled, padLeft: parseFloat(style.paddingLeft), padRight: parseFloat(style.paddingRight) };
    });
    const sizes = [];
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      sizes.push({ text: node.textContent.trim().slice(0, 40), size: parseFloat(view.getComputedStyle(node.parentElement).fontSize) });
    }
    const h1 = doc.querySelector('h1'), card = doc.querySelector('.card'), tile = doc.querySelector('.tile');
    out.push({
      id, width, scrollWidth: doc.documentElement.scrollWidth, clientWidth: doc.documentElement.clientWidth, controls, sizes,
      h1Size: h1 ? parseFloat(view.getComputedStyle(h1).fontSize) : null,
      cardWidth: card ? card.getBoundingClientRect().width : null,
      tile: tile ? { width: tile.getBoundingClientRect().width, color: view.getComputedStyle(tile).backgroundColor } : null,
      font: view.getComputedStyle(doc.body).fontFamily,
    });
    frame.remove();
  }
  document.getElementById('out').textContent = '@@SCREENS' + JSON.stringify(out) + 'SCREENS@@';
})();
</script></body></html>`;
}

// Hands the saved screens to the browser, and passes requests for styles and typefaces on to the app.
function serveSnapshots() {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const html = { 'content-type': 'text/html; charset=utf-8' };
    if (path === '/__screens.html') { res.writeHead(200, html); res.end(measuringPage(SCREENS.map((s) => s.id))); return; }
    const snapshot = path.match(/^\/snapshot\/([a-z-]+)\.html$/)?.[1];
    if (snapshot && pages[snapshot]) { res.writeHead(200, html); res.end(pages[snapshot].html.replace(/<script\b[\s\S]*?<\/script>/gi, '')); return; }
    try {
      const reply = await fetch(app.origin + req.url);
      res.writeHead(reply.status, { 'content-type': reply.headers.get('content-type') ?? 'application/octet-stream' });
      res.end(Buffer.from(await reply.arrayBuffer()));
    } catch { res.writeHead(502); res.end(); }
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

async function collect() {
  pages['sign-in'] = await app.visitor().open('/sign-in');

  const starter = { sub: 'stand-in-screens-1', email: 'screens.one@test.example', email_verified: true, name: NAME };
  const { householdId: unnamed } = await app.invite(starter.email);
  const first = app.visitor();
  pages['welcome-new'] = (await first.signIn(starter)).landed;
  pages.home = await first.open('/');

  const { householdId } = await app.invite('screens.owner@test.example');
  await app.rows('update households set name = $2 where id = $1', [householdId, HOUSEHOLD]);
  const joiner = { sub: 'stand-in-screens-2', email: 'screens.two@test.example', email_verified: true, name: NAME };
  await app.invite(joiner.email, { name: HOUSEHOLD });
  pages['welcome-join'] = (await app.visitor().signIn(joiner)).landed;

  pages['not-invited'] = (await app.visitor().signIn({ sub: 'stand-in-screens-3', email: REFUSED, email_verified: true, name: NAME })).landed;

  await app.invite(UNVERIFIED);
  pages['not-verified'] = (await app.visitor().signIn({ sub: 'stand-in-screens-4', email: UNVERIFIED, email_verified: false, name: NAME })).landed;
  assert.ok(unnamed);

  const browser = findBrowser(process.env, process.platform);
  if (!browser) throw new Error('No Chrome, Chromium or Edge was found. Install one, or set CHROME_PATH.');
  const server = await serveSnapshots();
  try {
    const dom = await dumpDom(browser, `http://127.0.0.1:${server.address().port}/__screens.html`);
    const found = dom.match(/@@SCREENS(\[[\s\S]*?\])SCREENS@@/);
    if (!found) throw new Error('The browser gave no measurements.');
    measured = JSON.parse(found[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  } finally {
    server.close();
  }
}

before(async () => {
  try { app = await startApp(); await collect(); } catch (error) { failure = error; }
}, { timeout: 420000 });

after(async () => { if (app) await app.stop(); });

const ready = () => { if (failure) throw failure; return { pages, measured }; };
const at = (id, width) => ready().measured.find((m) => m.id === id && m.width === width);

test('T14: each screen says what its drawing says (R22)', { todo: true }, () => {
  for (const screen of SCREENS.filter((s) => s.source)) {
    const page = ready().pages[screen.id];
    assert.equal(page.status, 200, screen.id);
    assert.equal(squeeze(visibleText(bodyOf(page.html))), squeeze(drawingText(screen.source, screen.values)), `${screen.id} differs from the ${screen.source} drawing`);
  }
});

test('T14: no screen scrolls sideways at 1440 or at 390 pixels (R22)', { todo: true }, () => {
  for (const screen of SCREENS) for (const width of WIDTHS) {
    const m = at(screen.id, width);
    assert.ok(m, `${screen.id} was not opened at ${width} pixels`);
    assert.equal(m.error, undefined, `${screen.id} at ${width}: ${m.error}`);
    assert.ok(m.scrollWidth <= m.clientWidth + 1, `${screen.id} scrolls sideways at ${width} pixels: ${m.scrollWidth} in ${m.clientWidth}`);
  }
});

test('T14: every button and link is at least 44 pixels tall, and a filled or outlined one has side padding (R23)', { todo: true }, () => {
  for (const screen of SCREENS) for (const width of WIDTHS) {
    const m = at(screen.id, width);
    assert.ok(m.controls.length > 0, `${screen.id} has a way out`);
    for (const control of m.controls) {
      assert.ok(control.height >= 44, `${screen.id} at ${width}: "${control.text}" is ${control.height} pixels tall`);
      if (control.filled) assert.ok(control.padLeft >= 12 && control.padRight >= 12, `${screen.id} at ${width}: "${control.text}" has no side padding`);
    }
  }
});

test('T14: no text is smaller than 12 pixels (R23)', { todo: true }, () => {
  for (const screen of SCREENS) for (const width of WIDTHS) {
    const m = at(screen.id, width);
    assert.ok(m.sizes.length > 0);
    for (const item of m.sizes) assert.ok(item.size >= 12, `${screen.id} at ${width}: "${item.text}" is ${item.size} pixels`);
  }
});

test('T14: the measurements of each screen match its drawing (R22)', { todo: true }, () => {
  for (const screen of SCREENS.filter((s) => s.source)) for (const width of WIDTHS) {
    const m = at(screen.id, width);
    assert.equal(m.h1Size, screen.source === 'SignIn' ? 30 : 24, `${screen.id}: heading size`);
    // The card is 400 pixels wide on a desktop, and fills a phone screen less 16 pixels each side.
    assert.equal(Math.round(m.cardWidth), width === 1440 ? 400 : 358, `${screen.id} at ${width}: card width`);
    assert.deepEqual(m.tile, { width: 40, color: 'rgb(126, 34, 206)' }, `${screen.id}: the logo tile`);
    assert.match(m.font, /Inter/, `${screen.id}: typeface`);
    for (const control of m.controls.filter((c) => c.filled)) {
      if (screen.source === 'Refused' || screen.source === 'Unverified') assert.ok(control.width < m.cardWidth - 60, `${screen.id}: "${control.text}" is as wide as its words, not the card`);
      else assert.ok(control.width > m.cardWidth - 60, `${screen.id}: "${control.text}" fills the card`);
    }
  }
});

test('every screen is in English, names itself in the browser tab and fits a phone', { todo: true }, () => {
  for (const screen of SCREENS) {
    const { html } = ready().pages[screen.id];
    assert.match(html, /<html[^>]*\blang="en"/, screen.id);
    assert.match(html, /<title>[^<]*Fledge[^<]*<\/title>/, screen.id);
    assert.match(html, /<meta name="viewport" content="[^"]*width=device-width/, screen.id);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, `${screen.id} has one heading`);
  }
});

test('the wording of every screen passes the wording check', { todo: true }, () => {
  for (const screen of SCREENS) {
    assert.deepEqual(checkText(`${screen.id}.html`, ready().pages[screen.id].html), [], screen.id);
  }
});

test('no screen shows a figure, and none claims more than is built', { todo: true }, () => {
  for (const screen of SCREENS) {
    const text = visibleText(bodyOf(ready().pages[screen.id].html));
    assert.doesNotMatch(text, /[$€£]|\d/, screen.id);
    assert.doesNotMatch(text, /password is|sign up|create (an |your )?account/i, screen.id);
  }
});
