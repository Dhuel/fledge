// Home on a first visit and the step 1 form, opened in a real browser. Run `npm run build` first, then `npm run test:app`.
// These are the acceptance tests from 02_Specification/home-first-visit.md that need a key, a pointer or a screen width.
// It needs Chrome, Chromium or Edge, like the width check. Nothing is sent anywhere but this computer.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startApp, visibleText } from '../helpers/app.mjs';
import { openBrowser } from '../helpers/browser.mjs';
import { addSaving } from '../helpers/savings-stand-in.mjs';

const FORM = '/set-up/household';
const NOTE = 'Each step switches on a page: step 2 Savings, step 3 Goals. A saved step can be changed.';
const PURPLE = 'rgb(126, 34, 206)';
const LINE = 'rgb(217, 224, 234)';
const RED = 'rgb(180, 35, 24)';
const WIDE = 1440;
const PHONE = 390;

let app = null;
let browser = null;
let tab = null;
let failure = null;

before(async () => {
  try {
    app = await startApp();
    browser = await openBrowser();
    tab = await browser.page();
  } catch (error) { failure = error; }
}, { timeout: 300000 });

after(async () => {
  if (browser) await browser.close();
  if (app) await app.stop();
});

const ready = () => { if (failure) throw failure; return app; };
const squeeze = (text) => text.replace(/\s+/g, '');

const person = (key) => ({ sub: `stand-in-screen-${key}`, email: `screen.${key}@test.example`, email_verified: true, name: `Test Person ${key}` });

// A signed-in person whose household is in one of the three states, with the browser signed in as them.
async function visit(state, key) {
  const who = person(key);
  const name = state === 'new' ? null : `Test Household ${key}`;
  const { householdId } = await ready().invite(who.email);
  if (name) await app.rows('update households set name = $2 where id = $1', [householdId, name]);
  if (state === 'saving') await addSaving(app, householdId);
  const visitor = app.visitor();
  await visitor.signIn(who);
  await tab.scripts(true);
  await tab.signInAs(visitor);
  return { who, name, householdId, visitor };
}

// Opens a page at a width and waits until its buttons answer.
async function show(path, width) {
  await tab.size(width);
  await tab.open(app.origin + path);
  await tab.moveAway();
  await tab.until("document.readyState === 'complete'", 'the page to load');
}
const answering = () => tab.until("(() => { const q = document.querySelector('button.q'); return Boolean(q) && Object.keys(q).some((k) => k.startsWith('__react')); })()", 'the page scripts to start');

// The words a drawing on the design record shows, with each dashed box filled.
// A drawing of a wide screen also holds the phone's top bar, which its style hides. It is left out here.
function drawingWords(name, values = {}, { part = null } = {}) {
  const record = readFileSync('01_Design/screens/2-home-first-visit.html', 'utf8');
  const start = record.indexOf(`data-screen="${name}"`);
  assert.ok(start > 0, `the design record has a drawing named ${name}`);
  let drawing = record.slice(record.indexOf('>', start) + 1, record.indexOf('<figcaption>', start));
  if (!/class="mk-entry[^"]*\bphone\b/.test(drawing)) drawing = drawing.replace(/<div class="top">[\s\S]*?<\/span><\/div>/, '');
  if (part) drawing = drawing.slice(drawing.indexOf(part));
  let words = visibleText(drawing);
  for (const [box, value] of Object.entries(values)) words = words.split(box).join(value);
  return words;
}

// Read in the page: the words on screen, in order. Hidden parts are left out.
// A part inside a closed menu still has a box, so the browser itself is asked whether each part is shown.
const WORDS = (within = 'body') => `(() => {
  const out = [];
  const root = document.querySelector(${JSON.stringify(within)});
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript')) continue;
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    out.push(node.textContent.trim());
  }
  return out.join(' ').replace(/\\s+/g, ' ');
})()`;

// Read in the page: where the parts of Home sit. Opening the note must change none of it.
const PLACES = `JSON.stringify([...document.querySelectorAll('h1, h2, button.q, ol.steps > li, ol.steps a, aside.side, aside.side .nav, .bar, .bar *, header.top, main')].map((el) => { const b = el.getBoundingClientRect(); return [el.tagName, Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }))`;

// Read in the page: the measurements the drawings and the standards set.
const MEASURES = `(() => {
  const seen = (el) => el.checkVisibility({ visibilityProperty: true });
  const box = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height, right: b.right, bottom: b.bottom }; };
  const one = (selector) => { const el = [...document.querySelectorAll(selector)].find(seen); return el ? { ...box(el), size: parseFloat(getComputedStyle(el).fontSize), weight: getComputedStyle(el).fontWeight } : null; };
  const controls = [...document.querySelectorAll('a, button, summary, input:not([type=hidden])')].filter(seen).map((el) => {
    const style = getComputedStyle(el);
    return { text: (el.textContent || el.getAttribute('aria-label') || el.name || '').trim(), height: box(el).height, width: box(el).width, background: style.backgroundColor, tag: el.tagName };
  });
  const sizes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript') || !seen(el)) continue;
    sizes.push({ text: node.textContent.trim().slice(0, 40), size: parseFloat(getComputedStyle(el).fontSize) });
  }
  const steps = [...document.querySelectorAll('ol.steps > li')].map((el) => {
    const style = getComputedStyle(el);
    const button = el.querySelector('a');
    return { ...box(el), current: el.getAttribute('aria-current') === 'step', border: style.borderTopColor, shadow: style.boxShadow, button: box(button), buttonBackground: getComputedStyle(button).backgroundColor };
  });
  const tip = document.querySelector('.tip');
  const field = document.querySelector('input[name=name]');
  const label = field ? document.querySelector('label[for="' + field.id + '"]') : null;
  const tile = [...document.querySelectorAll('.tile')].find(seen);
  return {
    scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, controls, sizes, steps,
    h1: one('h1'), h2: one('h2'), side: one('aside.side'), bar: one('.bar'), top: one('header.top'), menu: one('details.menu > summary'), panel: one('details.menu .panel'), main: one('main'),
    tile: tile ? { width: box(tile).width, color: getComputedStyle(tile).backgroundColor } : null,
    font: getComputedStyle(document.body).fontFamily,
    tip: tip && seen(tip) ? { ...box(tip), position: getComputedStyle(tip).position, border: getComputedStyle(tip).borderTopColor } : null,
    card: one('.formCard'),
    field: field ? { ...box(field), border: getComputedStyle(field).borderTopColor, edge: parseFloat(getComputedStyle(field).borderTopWidth), invalid: field.getAttribute('aria-invalid'), value: field.value } : null,
    label: label && seen(label) ? box(label) : null,
    message: one('p.e'), messageColor: document.querySelector('p.e') ? getComputedStyle(document.querySelector('p.e')).color : null, messageIcon: Boolean(document.querySelector('p.e svg')),
  };
})()`;

// Read in the page: every pair of text color and the color behind it, with its contrast.
const PAIRS = `(() => {
  const parse = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const behind = (el) => { const layers = []; for (let at = el; at; at = at.parentElement) layers.push(parse(getComputedStyle(at).backgroundColor)); let color = { r: 255, g: 255, b: 255, a: 1 }; for (const layer of layers.reverse()) color = over(layer, color); return color; };
  const light = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const pairs = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript') || !el.checkVisibility({ visibilityProperty: true })) continue;
    const back = behind(el), text = over(parse(getComputedStyle(el).color), back);
    const a = light(text), b = light(back);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const key = getComputedStyle(el).color + ' on rgb(' + [back.r, back.g, back.b].map(Math.round).join(', ') + ')';
    if (!pairs.has(key)) pairs.set(key, { pair: key, ratio: Math.round(ratio * 100) / 100, text: node.textContent.trim().slice(0, 30) });
  }
  return [...pairs.values()];
})()`;

// Read in the page: the control that has focus, and the outline it shows.
const FOCUSED = `(() => { const el = document.activeElement; if (!el || el === document.body) return null; const style = getComputedStyle(el); return { name: (el.getAttribute('aria-label') || el.textContent || el.name || '').trim(), help: el.matches('button.q'), style: style.outlineStyle, width: parseFloat(style.outlineWidth), color: style.outlineColor }; })()`;
const CONTROLS = `[...document.querySelectorAll('a[href], button, summary, input:not([type=hidden])')].filter((el) => el.checkVisibility({ visibilityProperty: true })).length`;

const noteShown = () => tab.read("(() => { const tip = document.querySelector('.tip'); return Boolean(tip) && tip.checkVisibility(); })()");
const helpState = () => tab.read("document.querySelector('button.q').getAttribute('aria-expanded')");

// Presses Tab until the "?" has focus.
async function tabToHelp() {
  for (let i = 0; i < 30; i += 1) {
    await tab.press('Tab');
    if ((await tab.read(FOCUSED))?.help) return;
  }
  assert.fail('Tab never reached the "?"');
}

function checkStandards(m, where) {
  assert.ok(m.scrollWidth <= m.clientWidth + 1, `${where} scrolls sideways: ${m.scrollWidth} in ${m.clientWidth}`);
  assert.ok(m.controls.length > 0, `${where} has controls`);
  for (const control of m.controls) assert.ok(control.height >= 44, `${where}: "${control.text}" is ${control.height} pixels tall`);
  for (const item of m.sizes) assert.ok(item.size >= 12, `${where}: "${item.text}" is ${item.size} pixels`);
}

test('T9: the "?" opens a note with its two sentences, Close removes it, and nothing else moves (R16, R19)', async () => {
  await visit('new', 'nine');
  for (const width of [WIDE, PHONE]) {
    await show('/', width);
    await answering();
    const before = await tab.read(PLACES);
    assert.equal(await noteShown(), false, 'the note is closed to begin with');
    assert.equal(await helpState(), 'false');
    await tab.click('button.q');
    await tab.until("Boolean(document.querySelector('.tip'))", 'the note to open');
    assert.equal(await tab.read(WORDS('.tip')), `${NOTE} Close`);
    assert.equal(await helpState(), 'true', 'assistive technology is told the note is open');
    const m = await tab.read(MEASURES);
    assert.equal(m.tip.position, 'absolute', 'the note floats over the page');
    assert.ok(m.tip.right <= width && m.tip.left >= 0, `the note is on screen at ${width} pixels`);
    assert.equal(await tab.read(PLACES), before, `opening the note moved something at ${width} pixels`);
    checkStandards(m, `Home with the note open at ${width}`);
    await tab.click('.tip button');
    await tab.until("!document.querySelector('.tip')", 'the note to close');
    assert.equal(await tab.read(PLACES), before, `closing the note moved something at ${width} pixels`);
    assert.ok((await tab.read(FOCUSED)).help, 'focus is back on the "?" after Close');
  }
});

test('T10: with the keyboard only, the note opens with Enter and Space and closes with Escape (R17, R18)', async () => {
  await visit('new', 'ten');
  await show('/', WIDE);
  await answering();
  await tabToHelp();
  await tab.press('Enter');
  assert.equal(await noteShown(), true, 'Enter opens the note');
  await tab.press('Escape');
  assert.equal(await noteShown(), false, 'Escape closes it');
  assert.ok((await tab.read(FOCUSED)).help, 'and focus is back on the "?"');
  await tab.press('Space');
  assert.equal(await noteShown(), true, 'Space opens the note');
  // Escape also closes it when focus has moved on to the Close button inside the note.
  await tab.press('Tab');
  assert.equal((await tab.read(FOCUSED)).name, 'Close', 'Close is the next stop after the "?"');
  await tab.press('Escape');
  assert.equal(await noteShown(), false);
  assert.ok((await tab.read(FOCUSED)).help, 'focus returns to the "?" from inside the note');
  await tab.press('Enter');
  await tab.press('Tab');
  await tab.press('Enter');
  assert.equal(await noteShown(), false, 'Close works from the keyboard');
  assert.ok((await tab.read(FOCUSED)).help);
});

test('T11: the note shows while the pointer rests on the "?" (R17)', async () => {
  await visit('new', 'eleven');
  await show('/', WIDE);
  await answering();
  const before = await tab.read(PLACES);
  await tab.hover('button.q');
  await tab.until("Boolean(document.querySelector('.tip'))", 'the note to open under the pointer');
  assert.equal(await tab.read(WORDS('.tip')), `${NOTE} Close`);
  assert.equal(await tab.read(PLACES), before, 'nothing else moved');
  await tab.moveAway();
  await tab.until("!document.querySelector('.tip')", 'the note to go when the pointer leaves');
});

test('T14: at 390 pixels the navigation is behind a menu button, and opened it shows the same items and Sign out (R23)', async () => {
  await visit('new', 'fourteen');
  await show('/', WIDE);
  const wide = await tab.read(WORDS('aside.side nav'));
  assert.equal(wide, 'Start Home Money Savings Set up Goals Set up Support Settings');
  for (const scripts of [true, false]) {
    await tab.scripts(scripts);
    await show('/', PHONE);
    let m = await tab.read(MEASURES);
    assert.equal(m.side, null, 'the navigation beside the page is folded away');
    assert.equal(m.bar, null, 'and so is the wide top bar');
    assert.ok(m.menu && m.menu.height >= 44, 'a menu button shows');
    assert.equal(m.panel, null, 'the menu is closed to begin with');
    await tab.click('details.menu > summary');
    await tab.until("document.querySelector('details.menu').open", 'the menu to open');
    m = await tab.read(MEASURES);
    assert.equal(await tab.read(WORDS('details.menu .panel nav')), wide, `the same items, with page scripts ${scripts ? 'on' : 'off'}`);
    assert.ok((await tab.read(WORDS('details.menu .panel'))).endsWith('Test Person fourteen Sign out'), 'and the person with Sign out');
    assert.ok(m.controls.some((c) => c.text === 'Sign out' && c.tag === 'BUTTON'));
    checkStandards(m, 'Home at 390 with the menu open');
  }
  await tab.scripts(true);
});

test('T24: the form saves a name with page scripts switched off (R38)', async () => {
  const { householdId } = await visit('new', 'twenty-four');
  await tab.scripts(false);
  await show(FORM, WIDE);
  await tab.click('input[name=name]');
  await tab.type('Test Household No Scripts');
  await tab.click('.acts button');
  await tab.until("location.pathname === '/set-up/saving'", 'step 2 to open');
  assert.deepEqual(await app.rows('select name from households where id = $1', [householdId]), [{ name: 'Test Household No Scripts' }]);
  // The messages need no page scripts either.
  const second = await visit('new', 'twenty-four.second');
  await tab.scripts(false);
  await show(FORM, WIDE);
  await tab.click('.acts button');
  await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
  assert.equal(await tab.read(WORDS('p.e')), 'Enter a name for your household.');
  assert.deepEqual(await app.rows('select name from households where id = $1', [second.householdId]), [{ name: null }]);
  await tab.scripts(true);
});

test('T24: the form saves the same way with page scripts on, and keeps what was typed beside a message (R35, R38)', async () => {
  const { householdId } = await visit('new', 'twenty-four.scripts');
  await show(FORM, WIDE);
  await tab.until("(() => { const f = document.querySelector('form.formCard'); return Boolean(f) && Object.keys(f).some((k) => k.startsWith('__react')); })()", 'the page scripts to start');
  const tooLong = 'Test Household '.padEnd(61, 'x');
  await tab.click('input[name=name]');
  await tab.type(tooLong);
  await tab.press('Enter');
  await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
  const m = await tab.read(MEASURES);
  assert.equal(await tab.read(WORDS('p.e')), 'Use 60 characters or fewer.');
  assert.equal(m.field.value, tooLong, 'what was typed is still in the field');
  assert.equal(await tab.read('location.pathname'), FORM, 'the person stays on the form');
  await tab.read("document.querySelector('input[name=name]').select()");
  await tab.type('Test Household With Scripts');
  await tab.click('.acts button');
  await tab.until("location.pathname === '/set-up/saving'", 'step 2 to open');
  assert.deepEqual(await app.rows('select name from households where id = $1', [householdId]), [{ name: 'Test Household With Scripts' }]);
  // Going back to Home without loading the page afresh still shows the step as Done, and the name in the top bar.
  // Step 2 is its form now. "Cancel" on it is a link back to Home.
  await tab.click('.acts a');
  await tab.until("location.pathname === '/' && Boolean(document.querySelector('ol.steps'))", 'Home to open');
  assert.equal(await tab.read(WORDS('ol.steps > li')), '1. Name your household Done Change');
  assert.ok((await tab.read(WORDS('.bar'))).startsWith('Test Household With Scripts'));
});

test('T31: Home in its three states matches its drawing at 1440 pixels and fits at 390 (R42, R44)', async () => {
  const drawings = { new: 'Home on a first visit, as chosen', named: 'Home with 1 of 3 steps done, as chosen', saving: 'Home with 2 of 3 steps done, as chosen' };
  for (const [state, drawing] of Object.entries(drawings)) {
    const { who, name } = await visit(state, `thirty-one.${state}`);
    const values = { 'name from Google': who.name, 'household name': name ?? '' };
    await show('/', WIDE);
    const m = await tab.read(MEASURES);
    assert.equal(squeeze(await tab.read(WORDS())), squeeze(drawingWords(drawing, values)), `${state}: the words differ from the drawing`);
    checkStandards(m, `Home (${state}) at 1440`);
    assert.equal(m.h1.size, 30, 'the title is 30 pixels');
    assert.equal(m.h2.size, 18, 'the Set up heading is 18 pixels');
    assert.equal(Math.round(m.side.width), 256, 'the navigation is 256 pixels wide');
    assert.equal(m.top, null, 'the phone menu is not shown on a wide screen');
    assert.deepEqual(m.tile, { width: 40, color: PURPLE }, 'the logo tile');
    assert.match(m.font, /Inter/, 'the typeface');
    assert.equal(m.steps.length, 3);
    const current = { new: 0, named: 1, saving: 2 }[state];
    m.steps.forEach((step, i) => {
      assert.equal(step.current, i === current, `${state}: step ${i + 1} current`);
      assert.equal(step.border, i === current ? PURPLE : LINE, `${state}: step ${i + 1} outline color`);
      assert.equal(step.shadow !== 'none', i === current, `${state}: only the current step has the thicker outline`);
      assert.equal(step.buttonBackground === PURPLE, i === current, `${state}: only the current step has a filled button`);
      assert.equal(Math.round(step.button.width), 224, `${state}: each step button is 224 pixels wide`);
      assert.ok(step.height >= 44 && step.width > 700, `${state}: each step is a full row`);
    });
    assert.equal(m.controls.filter((c) => c.background === PURPLE).length, 1, `${state}: one filled button on the screen`);
    // R15: the space under the steps stays empty. The last step is the last thing on the page.
    const last = m.steps[2];
    assert.ok(m.main.bottom - last.bottom <= 48, `${state}: nothing is added under the steps`);

    await show('/', PHONE);
    const p = await tab.read(MEASURES);
    checkStandards(p, `Home (${state}) at 390`);
    assert.equal(p.side, null);
    assert.equal(p.h1.size, 30);
    p.steps.forEach((step, i) => {
      assert.ok(Math.abs(step.button.width - (step.width - 26)) <= 1, `${state}: on a phone each button takes the full width under its step`);
      assert.ok(step.button.top > step.top + 20, `${state}: step ${i + 1} button sits under its words`);
      assert.equal(Math.round(step.left), 16, 'the page has 16 pixels each side');
    });
    if (state === 'new') {
      await tab.click('details.menu > summary');
      await tab.until("document.querySelector('details.menu').open", 'the menu to open');
      assert.equal(squeeze(await tab.read(WORDS())), squeeze(drawingWords('Home on a first visit, as chosen, on a phone with the menu open', values)), 'the phone drawing, with the menu open');
      checkStandards(await tab.read(MEASURES), 'Home at 390 with the menu open');
    }
  }
});

test('T31: the open note matches its drawing at both widths (R42)', async () => {
  const { who } = await visit('new', 'thirty-one.note');
  await show('/', WIDE);
  await answering();
  await tab.click('button.q');
  await tab.until("Boolean(document.querySelector('.tip'))", 'the note to open');
  assert.equal(squeeze(await tab.read(WORDS())), squeeze(drawingWords('Home on a first visit, as chosen, with the note open', { 'name from Google': who.name })));
  let m = await tab.read(MEASURES);
  assert.equal(Math.round(m.tip.width), 260, 'the note is 260 pixels wide');
  assert.ok(m.tip.top > m.h2.top && m.tip.top < m.steps[0].top + 10, 'it opens just under the "?"');
  checkStandards(m, 'the open note at 1440');
  await show('/', PHONE);
  await answering();
  await tab.click('button.q');
  await tab.until("Boolean(document.querySelector('.tip'))", 'the note to open');
  m = await tab.read(MEASURES);
  assert.ok(m.tip.right <= PHONE - 8 && m.tip.left >= 8, 'the note fits a phone screen');
  checkStandards(m, 'the open note at 390');
});

test('T31: the step 1 form matches its drawing, and uses the same top bar and navigation as Home (R43, R44, R36)', async () => {
  const { who } = await visit('new', 'thirty-one.form');
  await show('/', WIDE);
  const homeShell = [await tab.read(WORDS('aside.side')), await tab.read(WORDS('.bar'))];
  await show(FORM, WIDE);
  let m = await tab.read(MEASURES);
  assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(drawingWords('Name your household', {}, { part: '<p class="crumb">' })), 'the form differs from its drawing');
  assert.deepEqual([await tab.read(WORDS('aside.side')), await tab.read(WORDS('.bar'))], homeShell, 'the same navigation and top bar as Home');
  assert.equal(homeShell[1], `${who.name} Sign out`);
  checkStandards(m, 'the form at 1440');
  assert.equal(m.h1.size, 24, 'the heading is 24 pixels');
  assert.equal(Math.round(m.card.width), 480, 'the card is 480 pixels wide');
  assert.ok(m.label.bottom <= m.field.top + 1, 'the label sits above the field');
  assert.ok(Math.abs(m.field.width - (m.card.width - 50)) <= 1, 'the field fills the card');
  assert.equal(m.field.edge, 1);
  assert.equal(m.controls.filter((c) => c.background === PURPLE).length, 1, 'one filled button');
  assert.equal(m.message, null);

  // With a message: words, an icon and a thicker edge, so color is not the only signal (R36).
  await tab.click('.acts button');
  await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
  m = await tab.read(MEASURES);
  assert.equal(m.field.edge, 2, 'the field has a thicker edge');
  assert.equal(m.field.border, RED);
  assert.equal(m.field.invalid, 'true');
  assert.equal(m.messageColor, RED);
  assert.ok(m.messageIcon, 'the message has an icon');
  assert.ok(m.message.top >= m.field.bottom && m.message.top - m.field.bottom < 12, 'the message is beside the field');
  checkStandards(m, 'the form with a message at 1440');

  // The phone layout drawn on Entering your information: the menu on top, and the form directly under it.
  await show(FORM, PHONE);
  m = await tab.read(MEASURES);
  checkStandards(m, 'the form at 390');
  assert.equal(m.side, null);
  assert.ok(m.menu, 'the menu button shows');
  assert.equal(Math.round(m.card.width), PHONE - 32, 'the card fills the screen less 16 pixels each side');
  assert.ok(m.main.top - m.top.bottom <= 1, 'the form starts directly under the top bar');
  assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(drawingWords('Name your household', {}, { part: '<p class="crumb">' })));
});

test('T32: every color pair reaches 4.5 to 1, and every control shows a focus outline (R45)', async () => {
  const measured = [];
  const pairsOn = async (where) => { for (const pair of await tab.read(PAIRS)) measured.push({ where, ...pair }); };
  // Presses Tab through the whole page, and checks the outline at every stop.
  const tabThrough = async (where) => {
    const expected = await tab.read(CONTROLS);
    const stops = [];
    for (let i = 0; i < expected + 5; i += 1) {
      await tab.press('Tab');
      const stop = await tab.read(FOCUSED);
      if (!stop) break;
      stops.push(stop);
      assert.notEqual(stop.style, 'none', `${where}: "${stop.name}" shows no focus outline`);
      assert.ok(stop.width >= 2, `${where}: the outline on "${stop.name}" is ${stop.width} pixels`);
      if (stops.length === expected) break;
    }
    assert.equal(stops.length, expected, `${where}: Tab reached ${stops.length} of ${expected} controls`);
  };
  for (const state of ['new', 'saving']) {
    await visit(state, `thirty-two.${state}`);
    await show('/', WIDE);
    await answering();
    await pairsOn(`Home (${state})`);
    await tabThrough(`Home (${state}) at 1440`);
    await tab.click('button.q');
    await tab.until("Boolean(document.querySelector('.tip'))", 'the note to open');
    await pairsOn(`Home (${state}) with the note open`);
  }
  await show('/', PHONE);
  await tab.click('details.menu > summary');
  await tab.until("document.querySelector('details.menu').open", 'the menu to open');
  await pairsOn('Home at 390 with the menu open');
  await show('/', PHONE);
  await tabThrough('Home at 390');
  await show(FORM, WIDE);
  await pairsOn('the form');
  await tabThrough('the form at 1440');
  await show(FORM, WIDE);
  await tab.read("document.querySelector('input[name=name]').select()");
  await tab.type('   ');
  await tab.click('.acts button');
  await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
  await pairsOn('the form with a message');
  assert.ok(measured.length >= 12, 'pairs were measured');
  for (const { where, pair, ratio, text } of measured) assert.ok(ratio >= 4.5, `${where}: ${pair} is ${ratio} to 1, on "${text}"`);
});
