// Home once set up and its five forms, opened in a real browser. Run `npm run build` first, then `npm run test:app`.
// These are the acceptance tests from 02_Specification/home-set-up.md that need a pointer, a key or a screen width.
// It needs Chrome, Chromium or Edge, like the width check. Nothing is sent anywhere but this computer.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startApp, visibleText } from '../helpers/app.mjs';
import { openBrowser } from '../helpers/browser.mjs';
import { day, endSetup, saves } from '../helpers/set-up-household.mjs';

const ADD_SAVING = '/savings/add';
const ADD_GOAL = '/goals/add';
const balanceOf = (id) => `/savings/${id}/balance`;
const editSavingOf = (id) => `/savings/${id}/edit`;
const editGoalOf = (id) => `/goals/${id}/edit`;
const PURPLE = 'rgb(126, 34, 206)';
const GREEN = 'rgb(21, 128, 61)';
const RED = 'rgb(180, 35, 24)';
const WIDE = 1440;
const PHONE = 390;
const HOME_DRAWINGS = '01_Design/screens/4-home-set-up.html';
const FORM_DRAWINGS = '01_Design/screens/3-information-entry.html';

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
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shown = (date) => { const [y, m, d] = date.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };

const person = (key) => ({ sub: `stand-in-home-screen-${key}`, email: `home.screen.${key}@test.example`, email_verified: true, name: `Test Person ${key}` });

// A signed-in member of a household whose setup has ended, with the browser signed in as them.
// With a goal, the first saving counts toward it. `options` are those of the helper that ends setup.
async function visit(key, options = {}, householdName = `Test Household ${key}`) {
  const who = person(key);
  const { householdId } = await ready().invite(who.email);
  await app.rows('update households set name = $2 where id = $1', [householdId, householdName]);
  const visitor = app.visitor();
  await visitor.signIn(who);
  const [{ id: personId }] = await app.rows('select id from people where email = $1', [who.email]);
  const made = await endSetup(app, householdId, personId, options);
  await tab.scripts(true);
  await tab.signInAs(visitor);
  return { who, householdId, householdName, personId, visitor, ...made };
}

// Opens a page at a width and waits until it has loaded.
async function show(path, width) {
  await tab.size(width);
  await tab.open(app.origin + path);
  await tab.moveAway();
  await tab.until("document.readyState === 'complete'", 'the page to load');
}
const answering = () => tab.until("(() => { const f = document.querySelector('form.formCard'); return Boolean(f) && Object.keys(f).some((k) => k.startsWith('__react')); })()", 'the page scripts to start');
const at = (path) => tab.until(`location.pathname === ${JSON.stringify(path)} && document.readyState === 'complete'`, `${path} to open`);

// Types into a text field, as a person would.
async function type(name, text) {
  await tab.click(`input[name=${name}]`);
  await tab.read(`document.querySelector('input[name=${name}]').select()`);
  if (text) await tab.type(text);
}
// A date and a list are set through the field itself. The keys each takes depend on the browser.
const pickDate = (value) => tab.read(`(() => { const el = document.querySelector('input[name=date]'); el.value = ${JSON.stringify(value)}; return el.value; })()`);
const pickGoal = (value) => tab.read(`(() => { const el = document.querySelector('select[name=goal]'); el.value = ${JSON.stringify(value)}; return el.value; })()`);

const savingsOf = (id) => app.rows('select id, name from savings where household_id = $1 order by created_at, id', [id]);
const balancesOf = (id) => app.rows('select saving_id, amount::text as amount, true_on::text as true_on from saving_balances where household_id = $1 order by entered_at, id', [id]);
const goalsOf = (id) => app.rows('select id, name, target_amount::text as target_amount, target_date::text as target_date from goals where household_id = $1 order by created_at, id', [id]);
const linksOf = (id) => app.rows('select goal_id, saving_id from goal_savings where household_id = $1 order by saving_id', [id]);

// The words a drawing shows, from its title or its trail on, with each dashed box filled in the order given.
// `which` picks among drawings that share a name. The drawings show the navigation in an earlier style,
// so the frame around the screen is compared with the app's own, not with the drawing.
function drawingWords(file, name, boxes, which = 0) {
  const record = readFileSync(file, 'utf8');
  let start = -1;
  for (let i = 0; i <= which; i += 1) start = record.indexOf(`data-screen="${name}"`, start + 1);
  assert.ok(start > 0, `${file} has drawing ${which + 1} named ${name}`);
  const drawing = record.slice(record.indexOf('>', start) + 1, record.indexOf('<figcaption>', start));
  let body = drawing.slice(drawing.indexOf('<div class="body">'));
  const left = [...boxes];
  body = body.replace(/<span class="ph">([^<]*)<\/span>/g, (whole, label) => {
    assert.ok(left.length > 0, `${name}: the drawing has a dashed box "${label}" the test gave no value for`);
    const [expected, value] = left.shift();
    assert.equal(label, expected, `${name}: the dashed boxes come in the order the test expects`);
    return ` ${value} `;
  });
  assert.deepEqual(left, [], `${name}: every value the test gave has its dashed box`);
  return { words: visibleText(body), phone: /class="mk-entry[^"]*\bphone\b/.test(drawing), leads: record.slice(start, record.indexOf('>', start)).match(/data-leads="([^"]*)"/)?.[1] ?? '' };
}

// Read in the page: the words on screen, in order. Hidden parts are left out. A list shows the option that is picked.
const WORDS = (within = 'body') => `(() => {
  const out = [];
  const root = document.querySelector(${JSON.stringify(within)});
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript')) continue;
    if (el.tagName === 'OPTION') { if (el.selected) out.push(node.textContent.trim()); continue; }
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    out.push(node.textContent.trim());
  }
  return out.join(' ').replace(/\\s+/g, ' ');
})()`;

// Read in the page: the measurements the drawings and the standards set.
// A box to tick is measured by its row, which is its label and is what a person presses.
const MEASURES = `(() => {
  const seen = (el) => el.checkVisibility({ visibilityProperty: true });
  const box = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height, right: b.right, bottom: b.bottom }; };
  const type = (el) => { const s = getComputedStyle(el); return { size: parseFloat(s.fontSize), line: parseFloat(s.lineHeight), weight: s.fontWeight, upper: s.textTransform === 'uppercase', color: s.color }; };
  const one = (selector) => { const el = [...document.querySelectorAll(selector)].find(seen); return el ? { ...box(el), ...type(el), padding: parseFloat(getComputedStyle(el).paddingLeft), gap: parseFloat(getComputedStyle(el).rowGap) } : null; };
  const controls = [...document.querySelectorAll('a, button, summary, select, input:not([type=hidden])')].filter(seen).map((el) => {
    const pressed = el.type === 'checkbox' ? el.closest('label') : el;
    return { text: (el.getAttribute('aria-label') || el.textContent || el.name || '').trim().slice(0, 60), height: box(pressed).height, background: getComputedStyle(el).backgroundColor, tag: el.tagName };
  });
  const sizes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript, option') || !seen(el)) continue;
    sizes.push({ text: node.textContent.trim().slice(0, 40), size: parseFloat(getComputedStyle(el).fontSize) });
  }
  const card = document.querySelector('.formCard');
  const fields = [...document.querySelectorAll('.formCard > .f')].map((el) => {
    const input = el.querySelector('input, select');
    const label = el.querySelector('.l');
    const style = getComputedStyle(input);
    const help = el.querySelector('p.h');
    const message = el.querySelector('p.e');
    const sign = el.querySelector('.pre');
    return {
      ...box(el), name: input.name, type: input.type, value: input.value, input: box(input), label: box(label), labelText: label.textContent.trim(),
      edge: parseFloat(style.borderTopWidth), border: style.borderTopColor, invalid: input.getAttribute('aria-invalid'),
      help: help && seen(help) ? help.textContent.trim() : null,
      message: message && seen(message) ? { ...box(message), text: message.textContent.trim(), color: getComputedStyle(message).color, icon: Boolean(message.querySelector('svg')) && box(message.querySelector('svg')).width > 0 } : null,
      sign: sign ? sign.textContent : null,
      picks: [...el.querySelectorAll('label.pick')].map((row) => ({ ...box(row), name: row.querySelector('.pickName').textContent, ticked: row.querySelector('input').checked, off: row.querySelector('input').disabled, why: row.querySelector('.why')?.textContent ?? '' })),
    };
  });
  const buttons = [...document.querySelectorAll('.formCard .acts > *')].map((el) => ({ ...box(el), text: el.textContent.trim(), background: getComputedStyle(el).backgroundColor }));
  const rows = [...document.querySelectorAll('li.entry')].map((el) => {
    const track = el.querySelector('.track');
    const fill = el.querySelector('.track .fill');
    return {
      ...box(el), padding: parseFloat(getComputedStyle(el).paddingLeft), txt: box(el.querySelector('.txt')),
      buttons: [...el.querySelectorAll('a.btn')].map((b) => ({ ...box(b), text: b.textContent.trim(), read: b.getAttribute('aria-label'), background: getComputedStyle(b).backgroundColor })),
      track: track ? { ...box(track), edge: getComputedStyle(track).borderTopStyle, edgeColor: getComputedStyle(track).borderTopColor, edgeWidth: parseFloat(getComputedStyle(track).borderTopWidth), behind: getComputedStyle(track).backgroundColor, role: track.getAttribute('role'), read: track.getAttribute('aria-label'), fill: { ...box(fill), color: getComputedStyle(fill).backgroundColor } } : null,
    };
  });
  const tiles = [...document.querySelectorAll('.fig')].map((el) => ({ ...box(el), padding: parseFloat(getComputedStyle(el).paddingLeft), label: { ...type(el.querySelector('.k')), text: el.querySelector('.k').textContent }, figure: { ...type(el.querySelector('.v')), text: el.querySelector('.v').textContent }, note: type(el.querySelector('.s')) }));
  const parts = [...document.querySelectorAll('section.part')].map((el) => ({ ...box(el), padding: parseFloat(getComputedStyle(el).paddingLeft), heading: { ...type(el.querySelector('h2')), text: el.querySelector('h2').textContent }, button: box(el.querySelector('.partHead .btn')), gap: el.querySelector('.rows') ? parseFloat(getComputedStyle(el.querySelector('.rows')).rowGap) : null }));
  return {
    scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, controls, sizes, fields, buttons, rows, tiles, parts,
    h1: one('h1'), sub: one('p.sub'), crumb: one('p.crumb'), wide: one('.wide'), line: one('.doneLine'), lineWords: one('.doneLine .msg'), dismiss: one('.doneLine button'), tick: one('.doneLine svg'),
    side: one('aside.side'), bar: one('.bar'), top: one('header.top'), menu: one('details.menu > summary'), panel: one('details.menu .panel'), main: one('main'),
    card: card ? { ...box(card), padding: parseFloat(getComputedStyle(card).paddingLeft) + parseFloat(getComputedStyle(card).borderLeftWidth) } : null,
  };
})()`;

// Read in the page: every pair of text color and the color behind it, with its contrast.
const CONTRAST = `
  const parse = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const behind = (el) => { const layers = []; for (let at = el; at; at = at.parentElement) layers.push(parse(getComputedStyle(at).backgroundColor)); let color = { r: 255, g: 255, b: 255, a: 1 }; for (const layer of layers.reverse()) color = over(layer, color); return color; };
  const light = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratioOf = (one, two) => { const a = light(one), b = light(two); return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100; };
`;
const PAIRS = `(() => {${CONTRAST}
  const pairs = new Map();
  const add = (el, color, text) => {
    const back = behind(el);
    const key = color + ' on rgb(' + [back.r, back.g, back.b].map(Math.round).join(', ') + ')';
    if (!pairs.has(key)) pairs.set(key, { pair: key, ratio: ratioOf(over(parse(color), back), back), text });
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript, option') || !el.checkVisibility({ visibilityProperty: true })) continue;
    add(el, getComputedStyle(el).color, node.textContent.trim().slice(0, 30));
  }
  // What a person typed into a field, or picked from a list, is text too. So is the tick of the line, which is drawn.
  for (const el of document.querySelectorAll('input.in, select.in')) add(el, getComputedStyle(el).color, 'typed into ' + el.name);
  for (const el of document.querySelectorAll('.doneLine svg')) add(el, getComputedStyle(el).color, 'the tick');
  return [...pairs.values()];
})()`;
// Read in the page: the edge of every field, the edge of every bar and the fill of every bar, against the color around each.
const EDGES = `(() => {${CONTRAST}
  const out = [...document.querySelectorAll('input.in, select.in')].map((el) => { const around = behind(el.parentElement); return { name: 'the edge of ' + el.name, color: getComputedStyle(el).borderTopColor, ratio: ratioOf(over(parse(getComputedStyle(el).borderTopColor), around), around) }; });
  for (const el of document.querySelectorAll('.track')) {
    const around = behind(el.parentElement);
    const inside = behind(el);
    const fill = el.querySelector('.fill');
    out.push({ name: 'the edge of the bar', color: getComputedStyle(el).borderTopColor, ratio: ratioOf(over(parse(getComputedStyle(el).borderTopColor), around), around) });
    out.push({ name: 'the fill of the bar', color: getComputedStyle(fill).backgroundColor, ratio: ratioOf(parse(getComputedStyle(fill).backgroundColor), inside) });
  }
  return out;
})()`;

// Read in the page: the controls a keyboard can reach, and which of them has focus with what outline.
const REACHABLE = "[...document.querySelectorAll('a[href], button, summary, select, input:not([type=hidden])')].filter((el) => !el.disabled && el.checkVisibility({ visibilityProperty: true }))";
const FOCUSED = `(() => { const el = document.activeElement; if (!el || el === document.body) return null; const style = getComputedStyle(el); return { index: ${REACHABLE}.indexOf(el), name: (el.getAttribute('aria-label') || el.textContent || el.name || '').trim().slice(0, 50), style: style.outlineStyle, width: parseFloat(style.outlineWidth) }; })()`;

// R104: no sideways scroll, every field, button and link 44 pixels tall, and no text under 12 pixels.
function checkStandards(m, where) {
  assert.ok(m.scrollWidth <= m.clientWidth + 1, `${where} scrolls sideways: ${m.scrollWidth} in ${m.clientWidth}`);
  assert.ok(m.controls.length > 0, `${where} has controls`);
  for (const control of m.controls) assert.ok(control.height >= 44, `${where}: "${control.text}" is ${control.height} pixels tall`);
  for (const item of m.sizes) assert.ok(item.size >= 12, `${where}: "${item.text}" is ${item.size} pixels`);
}

// R103, with R62 of the entry specification: the card, the space between its fields, and its buttons. R106: one filled button, first.
function checkCard(m, width, where) {
  assert.equal(Math.round(m.card.width), width === WIDE ? 480 : PHONE - 32, `${where}: the card's width`);
  for (let i = 1; i < m.fields.length; i += 1) assert.equal(Math.round(m.fields[i].top - m.fields[i - 1].bottom), 16, `${where}: "${m.fields[i].labelText}" is 16 pixels under the field before it`);
  for (const field of m.fields) {
    assert.ok(field.label.bottom <= field.input.top + 1, `${where}: the label "${field.labelText}" stays visible above its field`);
    if (field.type !== 'checkbox') assert.ok(Math.abs(field.input.width - (m.card.width - 2 * m.card.padding)) <= 1, `${where}: "${field.labelText}" fills the card`);
    if (field.type !== 'checkbox') assert.equal(field.edge, field.message ? 2 : 1, `${where}: the edge of "${field.labelText}"`);
  }
  assert.equal(m.buttons[0].background, PURPLE, `${where}: the filled button comes first`);
  for (let i = 1; i < m.buttons.length; i += 1) {
    const [before, button] = [m.buttons[i - 1], m.buttons[i]];
    const sameRow = Math.abs(button.top - before.top) < 2;
    assert.equal(Math.round(sameRow ? button.left - before.right : button.top - before.bottom), 12, `${where}: "${button.text}" is 12 pixels from "${before.text}"`);
    assert.notEqual(button.background, PURPLE, `${where}: "${button.text}" is not filled`);
  }
  assert.equal(m.controls.filter((c) => c.background === PURPLE).length, 1, `${where}: one filled button on the screen`);
  assert.equal(m.h1.size, 24, `${where}: the heading is 24 pixels`);
}

// The frame around a screen, at the width in use: the navigation and the top bar, or the open menu on a phone.
async function frameOf(path, width) {
  await show(path, width);
  if (width === WIDE) return [await tab.read(WORDS('aside.side')), await tab.read(WORDS('.bar'))];
  await tab.click('details.menu > summary');
  await tab.until("document.querySelector('details.menu').open", 'the menu to open');
  return [(await tab.read(WORDS('details.menu'))).replace(/^Home /, '')];
}

// Presses Tab through the whole page, and checks the outline at every stop.
// A date field takes several presses, one for each of its parts, so the controls reached are counted, not the presses.
async function tabThrough(where) {
  const expected = await tab.read(`${REACHABLE}.length`);
  const reached = new Set();
  for (let i = 0; i < expected + 14 && reached.size < expected; i += 1) {
    await tab.press('Tab');
    const stop = await tab.read(FOCUSED);
    if (!stop) continue;
    assert.notEqual(stop.style, 'none', `${where}: "${stop.name}" shows no focus outline`);
    assert.ok(stop.width >= 2, `${where}: the outline on "${stop.name}" is ${stop.width} pixels`);
    assert.ok(stop.index >= 0, `${where}: "${stop.name}" is a control of the page`);
    reached.add(stop.index);
  }
  assert.equal(reached.size, expected, `${where}: Tab reached ${reached.size} of ${expected} controls`);
}

// The dashed boxes of a Home drawing, in the order drawn, filled with what the built screen shows for a household of the test.
function homeBoxes(mine, { goal }) {
  const top = [['household name', mine.householdName], ['amount', '$250.00'], ['number of savings', '1 saving']];
  const saving = [['saving name', 'Test Saving'], ['amount', '$250.00'], ['date', shown(day(-1))], ['name', mine.who.name]];
  const last = [['date', shown(day(-1))], ['name', mine.who.name]];
  if (!goal) return [...top, ...last, ...saving];
  return [...top, ['amount', '$250.00'], ['number of goals', '1 goal'], ...last, ...saving, ['goal name', 'Test Goal'], ['goal name', 'Test Goal'], ['amount', '$250.00'], ['target amount', '$500.00'], ['target date', shown(day(30))], ['amount', '$250.00']];
}

test('T66: Home with a goal, with no goal and on a later visit matches its drawing at 1440 and 390 pixels, and measures as set (R99, R100, R101, R104)', async () => {
  const states = [
    { what: 'with a goal', drawing: 'Home once set up', goal: true, line: true, leads: ['Add a saving', 'Update balance', 'Edit saving', 'Add a goal', 'Edit goal', 'Dismiss', 'Sign out'] },
    { what: 'with no goal', drawing: 'Home once set up, with no goal yet', goal: false, line: true, leads: ['Add a saving', 'Update balance', 'Edit saving', 'Add a goal', 'Dismiss', 'Sign out'] },
    { what: 'on a later visit', drawing: 'Home once set up, on a later visit', goal: true, line: false, leads: ['Add a saving', 'Update balance', 'Edit saving', 'Add a goal', 'Edit goal', 'Sign out'] },
  ];
  for (const state of states) {
    const mine = await visit(`sixty-six.${state.what.replace(/\W+/g, '-')}`, { goal: state.goal, amount: '250' });
    if (!state.line) await mine.visitor.post('/setup-line/dismiss');
    for (const width of [WIDE, PHONE]) {
      const where = `Home ${state.what} at ${width}`;
      // The drawing with a goal is drawn twice: on a wide screen, and on a phone.
      const drawn = drawingWords(HOME_DRAWINGS, state.drawing, homeBoxes(mine, state), state.drawing === 'Home once set up' && width === PHONE ? 1 : 0);
      if (state.drawing === 'Home once set up') assert.equal(drawn.phone, width === PHONE, 'the wide drawing and the phone drawing are the ones expected');
      await show('/', width);
      const m = await tab.read(MEASURES);
      assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(drawn.words), `${where} differs from its drawing`);
      // Every button the drawing says leads somewhere is on the built screen, and nothing else is.
      const built = [...new Set(m.controls.filter((c) => c.tag !== 'SUMMARY').map((c) => c.text.split(':')[0]))].filter((text) => !['Home', 'Savings', 'Goals', 'Settings'].includes(text));
      assert.deepEqual(built.sort(), state.leads.filter((text) => width === WIDE || text !== 'Sign out').sort(), `${where}: the buttons are those the drawing leads from`);
      checkStandards(m, where);
      assert.equal(m.controls.filter((c) => c.background === PURPLE).length, 1, `${where}: one filled button`);
      // R100: the content is at most 720 pixels wide. The tiles sit three in a row, or two on a phone, 12 pixels apart.
      assert.equal(Math.round(m.wide.width), width === WIDE ? 720 : PHONE - 32, `${where}: the width of the content`);
      assert.equal(m.tiles.length, 3);
      const [one, two, three] = m.tiles;
      assert.ok(Math.abs(one.top - two.top) < 1 && Math.round(two.left - one.right) === 12, `${where}: the first two tiles sit in a row, 12 pixels apart`);
      if (width === WIDE) assert.ok(Math.abs(three.top - one.top) < 1 && Math.round(three.left - two.right) === 12, 'three in a row on a wide screen');
      else assert.ok(Math.round(three.top - Math.max(one.bottom, two.bottom)) === 12 && Math.round(three.left) === Math.round(one.left), 'two in a row on a phone, and the third 12 pixels under them');
      assert.ok(Math.abs(one.width - two.width) < 1 && Math.abs(two.width - three.width) < 1, 'the tiles are equally wide');
      for (const tile of m.tiles) {
        assert.equal(tile.padding, 12, `${where}: a tile has 12 pixels of padding`);
        assert.deepEqual([tile.label.size, tile.label.upper, tile.note.size], [12, true, 12], `${where}: the label is 12 pixels in capitals, and the note is 12 pixels`);
        if (tile.figure.text !== 'No goal yet') assert.deepEqual([tile.figure.size, tile.figure.line, tile.figure.weight], [24, 32, '600'], `${where}: the figure "${tile.figure.text}"`);
      }
      // The measurements of the design record: the title, a part, a row and the bar.
      assert.deepEqual([m.h1.size, m.h1.line, m.h1.weight], [30, 36, '600'], `${where}: the title`);
      assert.ok(m.sub.top >= m.h1.bottom && m.sub.top - m.h1.bottom <= 5, `${where}: the household name sits under the title`);
      assert.equal(m.parts.length, 2);
      for (const part of m.parts) assert.deepEqual([part.padding, part.heading.size], [16, 16], `${where}: "${part.heading.text}" is a card with 16 pixels of padding, and its heading is 16 pixels`);
      assert.ok(m.parts[0].top < m.parts[1].top && m.tiles[0].bottom <= m.parts[0].top, 'the tiles, then Savings, then Goals');
      assert.equal(m.rows.length, state.goal ? 2 : 1);
      for (const row of m.rows) {
        assert.ok(row.height >= 44, `${where}: a row is ${row.height} pixels tall`);
        // R101: the buttons sit at the right, or under the text on a phone.
        for (const button of row.buttons) {
          if (width === WIDE) assert.ok(button.left >= row.txt.right && button.top < row.txt.bottom && button.bottom > row.txt.top, `${where}: "${button.text}" sits at the right of its row`);
          else assert.ok(button.top >= row.txt.bottom, `${where}: "${button.text}" sits under the text`);
          assert.ok(button.left >= row.left && button.right <= row.right + 0.5, `${where}: "${button.text}" stays inside its row`);
        }
        if (width === WIDE) assert.equal(Math.round(row.right - row.buttons.at(-1).right), 13, `${where}: the last button ends at the row's padding`);
      }
      if (state.goal) {
        const { track } = m.rows[1];
        assert.equal(Math.round(track.height), 12, `${where}: the bar is 12 pixels tall`);
        assert.deepEqual([track.role, track.read], ['img', '50 percent of the target is saved.']);
        assert.ok(Math.abs(track.fill.width / (track.width - 2 * track.edgeWidth) - 0.5) < 0.01, `${where}: the bar is filled by the share that is saved`);
      } else assert.equal(await tab.read("document.querySelectorAll('.track').length"), 0, 'no bar with no goal');
      // The line: green, with a tick in front of its words, and "Dismiss" 44 pixels tall.
      if (state.line) {
        assert.ok(m.line.top >= m.sub.bottom && m.line.bottom <= m.tiles[0].top, `${where}: the line comes first`);
        assert.equal(m.lineWords.color, GREEN);
        assert.ok(m.tick.width === 16 && m.tick.right <= m.lineWords.left + 30, 'the tick sits in front of the words');
        assert.ok(m.dismiss.height >= 44);
      } else assert.equal(m.line, null, `${where}: no line`);
      // The frame is the one the app has now, with groups, and the household name in the bar or the open menu (R6).
      if (width === WIDE) {
        assert.equal(await tab.read(WORDS('.bar')), `${mine.householdName} ${mine.who.name} Sign out`);
        assert.equal(await tab.read(WORDS('aside.side nav')), 'Start Home Money Savings Goals Support Settings');
        assert.equal(Math.round(m.side.width), 256);
      } else {
        assert.deepEqual([m.side, m.bar], [null, null]);
        assert.ok(m.menu.height >= 44 && m.panel === null, 'the menu button shows, closed');
      }
    }
  }
});

test('T66: with two savings and two goals, the rows are 12 pixels apart and each button is read with its row\'s name (R100, R101, R47)', async () => {
  const mine = await visit('sixty-six.rows');
  await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Two' });
  await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Two' });
  for (const width of [WIDE, PHONE]) {
    await show('/', width);
    const m = await tab.read(MEASURES);
    checkStandards(m, `Home with four rows at ${width}`);
    assert.deepEqual(m.parts.map((p) => p.gap), [12, 12]);
    assert.equal(Math.round(m.rows[1].top - m.rows[0].bottom), 12, 'two savings are 12 pixels apart');
    assert.equal(Math.round(m.rows[3].top - m.rows[2].bottom), 12, 'and so are two goals');
    // T20: by eye each button shows its own words, and assistive technology is given them with the row's name.
    assert.deepEqual(m.rows.map((r) => r.buttons.map((b) => [b.text, b.read])), [
      [['Update balance', 'Update balance: Test Saving'], ['Edit saving', 'Edit saving: Test Saving']],
      [['Update balance', 'Update balance: Test Saving Two'], ['Edit saving', 'Edit saving: Test Saving Two']],
      [['Edit goal', 'Edit goal: Test Goal']],
      [['Edit goal', 'Edit goal: Test Goal Two']],
    ]);
  }
});

test('T24: the bar\'s fill is the green of the line, and its track has a solid edge in the color of a field\'s edge (R36)', async () => {
  const mine = await visit('twenty-four');
  await show(ADD_SAVING, WIDE);
  const fieldEdge = (await tab.read(MEASURES)).fields[0].border;
  await show('/', WIDE);
  const m = await tab.read(MEASURES);
  const { track } = m.rows[1];
  assert.equal(track.fill.color, m.lineWords.color, 'the fill is the color of the line');
  assert.equal(track.fill.color, GREEN);
  assert.deepEqual([track.edge, track.edgeWidth, track.edgeColor], ['solid', 1, fieldEdge], 'a solid edge, in the color of a field\'s edge');
  assert.ok(track.fill.width > 0 && track.fill.width < track.width, 'the goal is part saved');
  assert.ok(Math.abs(track.fill.width / (track.width - 2) - 0.2) < 0.01, '100 of 500 fills a fifth of the bar');
  for (const edge of await tab.read(EDGES)) assert.ok(edge.ratio >= 3, `${edge.name} is ${edge.color}, ${edge.ratio} to 1 (R105)`);
  assert.equal(mine.goalId !== null, true);
});

test('T67: names of 60 characters and an amount of 999,999,999.99 show in full at 390 pixels, and the page does not scroll sideways (R102)', async () => {
  const long = (start) => start.padEnd(60, 'W');
  const names = { household: long('Test Household '), saving: long('Test Saving '), goal: long('Test Goal ') };
  const mine = await visit('sixty-seven', { saving: names.saving, amount: '999999999.99', goalName: names.goal, target: '999999999.99' }, names.household);
  await saves.addSaving(app, mine.personId, mine.householdId, { name: long('TestSavingWithNoSpace'), amount: '999999999.99' });
  for (const [path, width] of [['/', PHONE], ['/', WIDE], [balanceOf(mine.savingId), PHONE], [editSavingOf(mine.savingId), PHONE], [editGoalOf(mine.goalId), PHONE], [ADD_SAVING, PHONE], [ADD_GOAL, PHONE]]) {
    await show(path, width);
    const where = `${path} at ${width}`;
    const m = await tab.read(MEASURES);
    checkStandards(m, where);
    // Nothing is cut off: no part of the page hides what overflows it, and every word stays on the screen.
    const cut = await tab.read(`[...document.querySelectorAll('main *')].filter((el) => !el.closest('svg, select, input, .track') && el.checkVisibility() && (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible' || getComputedStyle(el).textOverflow === 'ellipsis' || el.getBoundingClientRect().right > document.documentElement.clientWidth + 1)).map((el) => el.className || el.tagName)`);
    assert.deepEqual(cut, [], `${where}: nothing is cut off`);
  }
  await show('/', PHONE);
  const words = await tab.read(WORDS('main'));
  for (const text of [names.household, names.saving, names.goal, long('TestSavingWithNoSpace'), '$999,999,999.99', '$1,999,999,999.98', `Counts toward ${names.goal}.`]) assert.ok(words.includes(text), `"${text}" shows in full`);
  const m = await tab.read(MEASURES);
  for (const tile of m.tiles) assert.ok(tile.right <= PHONE - 16 + 0.5 && tile.width <= (PHONE - 32 - 12) / 2 + 0.5, 'each tile keeps its place, and the figure wraps inside it');
});

test('T31: "Sign out" opens the sign-in screen at 1440 pixels and from the open menu at 390, and Home then opens it too (R50)', async () => {
  const mine = await visit('thirty-one');
  await show('/', WIDE);
  assert.equal(await tab.read("document.querySelector('.bar button').textContent"), 'Sign out');
  await tab.click('.bar button');
  await at('/sign-in');
  await tab.open(`${app.origin}/`);
  await at('/sign-in');
  // On a phone, "Sign out" sits in the open menu.
  await mine.visitor.signIn(mine.who);
  await tab.signInAs(mine.visitor);
  await show('/', PHONE);
  assert.equal(await tab.read("document.querySelector('h1').textContent"), 'Home');
  assert.equal(await tab.read("[...document.querySelectorAll('button')].filter((b) => b.textContent === 'Sign out' && b.checkVisibility({ visibilityProperty: true })).length"), 0, 'it is not on the closed screen');
  await tab.click('details.menu > summary');
  await tab.until("document.querySelector('details.menu').open", 'the menu to open');
  assert.ok((await tab.read(WORDS('details.menu .panel'))).endsWith(`${mine.householdName} ${mine.who.name} Sign out`), 'the household, the person and "Sign out" sit in the open menu');
  await tab.click('details.menu .who button');
  await at('/sign-in');
  await tab.open(`${app.origin}/`);
  await at('/sign-in');
});

test('T9: with page scripts switched off, "Dismiss" opens the same Home without the line, and it stays gone in a second browser (R12, R14)', async () => {
  const mine = await visit('nine');
  await tab.scripts(false);
  await show('/', WIDE);
  const before = await tab.read(WORDS('main'));
  assert.ok(before.includes('Setup is complete. Savings and Goals are switched on. Dismiss'));
  await tab.click('.doneLine button');
  await tab.until("location.pathname === '/' && document.readyState === 'complete' && !document.querySelector('.doneLine')", 'Home to open without the line');
  assert.equal(await tab.read(WORDS('main')), before.replace(' Setup is complete. Savings and Goals are switched on. Dismiss', ''), 'the same Home, without the line');
  await tab.scripts(true);
  // A second browser: a fresh sign-in of the same person.
  const second = app.visitor();
  await second.signIn(mine.who);
  await tab.signInAs(second);
  await show('/', PHONE);
  assert.equal(await tab.read("document.querySelector('h1').textContent"), 'Home');
  assert.equal(await tab.read("document.querySelectorAll('.doneLine').length"), 0);
  // With page scripts on, it works the same way.
  const other = await visit('nine.scripts');
  await show('/', WIDE);
  await tab.click('.doneLine button');
  await tab.until("location.pathname === '/' && document.readyState === 'complete' && !document.querySelector('.doneLine')", 'Home to open without the line');
  assert.notEqual((await app.rows('select setup_line_dismissed_at as at from household_members where person_id = $1', [other.personId]))[0].at, null);
});

test('T56: each of the five forms saves with page scripts switched off (R91)', async () => {
  const mine = await visit('fifty-six');
  const second = await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Two' });
  await tab.scripts(false);
  // Add a saving, with a goal picked from the list.
  await show(ADD_SAVING, WIDE);
  await type('name', 'Test Saving No Scripts');
  await type('amount', '1,250.5');
  await pickDate(day(-1));
  assert.equal(await pickGoal(second), second);
  await tab.click('.acts button');
  await at('/');
  const savings = await savingsOf(mine.householdId);
  assert.deepEqual(savings.map((s) => s.name), ['Test Saving', 'Test Saving No Scripts']);
  const added = savings[1].id;
  assert.deepEqual((await balancesOf(mine.householdId)).filter((b) => b.saving_id === added), [{ saving_id: added, amount: '1250.50', true_on: day(-1) }]);
  assert.ok((await linksOf(mine.householdId)).some((l) => l.saving_id === added && l.goal_id === second));
  // Update the balance. A refused save shows its message with no page scripts, and what was typed is still there.
  await show(balanceOf(added), WIDE);
  await type('amount', 'twelve');
  await tab.click('.acts button');
  await tab.until("document.querySelectorAll('p.e').length === 2", 'the messages to show');
  assert.deepEqual((await tab.read(MEASURES)).fields.map((f) => [f.value, f.message?.text ?? null]), [['twelve', 'Enter an amount. Use numbers only.'], ['', 'Enter the date the amount was true.']]);
  assert.equal(await tab.read('location.pathname + location.search'), balanceOf(added), 'the person stays on the form, and its address holds nothing typed');
  await type('amount', '1300');
  await pickDate(day(0));
  await tab.click('.acts button');
  await at('/');
  assert.deepEqual((await balancesOf(mine.householdId)).filter((b) => b.saving_id === added).map((b) => [b.amount, b.true_on]), [['1250.50', day(-1)], ['1300.00', day(0)]]);
  // Edit the saving: a new name, and a move to "No goal yet".
  await show(editSavingOf(added), WIDE);
  await type('name', 'Test Saving Renamed');
  await pickGoal('');
  await tab.click('.acts button');
  await at('/');
  assert.equal((await savingsOf(mine.householdId))[1].name, 'Test Saving Renamed');
  assert.equal((await linksOf(mine.householdId)).some((l) => l.saving_id === added), false);
  // Add a goal, with that saving ticked by a press on its row.
  await show(ADD_GOAL, WIDE);
  await type('name', 'Test Goal No Scripts');
  await type('target', '5,000');
  await pickDate(day(90));
  await tab.click('label.pick:not(.off)');
  await tab.click('.acts button');
  await at('/');
  const goals = await goalsOf(mine.householdId);
  assert.deepEqual(goals.map((g) => [g.name, g.target_amount, g.target_date]).at(-1), ['Test Goal No Scripts', '5000.00', day(90)]);
  assert.ok((await linksOf(mine.householdId)).some((l) => l.saving_id === added && l.goal_id === goals.at(-1).id));
  // Edit the goal: a new target, and its saving unticked.
  await show(editGoalOf(goals.at(-1).id), WIDE);
  assert.equal(await tab.read("[...document.querySelectorAll('label.pick input')].filter((box) => box.checked).length"), 1);
  await type('target', '6000');
  await tab.click('label.pick:has(input:checked)');
  await tab.click('.acts button');
  await at('/');
  assert.equal((await goalsOf(mine.householdId)).at(-1).target_amount, '6000.00');
  assert.equal((await linksOf(mine.householdId)).some((l) => l.saving_id === added), false);
  await tab.scripts(true);
});

test('T54, T56: with page scripts on, a refused save keeps what was typed, and each form saves without a fresh load (R89, R91)', async () => {
  const mine = await visit('fifty-four');
  await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Free' });
  await show(ADD_SAVING, WIDE);
  await answering();
  await type('name', 'Test Saving With Scripts');
  await type('amount', '-5');
  await pickGoal(mine.goalId);
  await tab.click('.acts button');
  await tab.until("document.querySelectorAll('p.e').length === 2", 'the messages to show');
  let m = await tab.read(MEASURES);
  assert.deepEqual(m.fields.map((f) => [f.value, f.message?.text ?? null]), [['Test Saving With Scripts', null], ['-5', 'Enter an amount. Use numbers only.'], ['', 'Enter the date the amount was true.'], [mine.goalId, null]], 'what was typed and picked is still there');
  assert.deepEqual([m.fields[1].edge, m.fields[1].border, m.fields[1].message.color, m.fields[1].message.icon, m.fields[1].invalid, m.fields[1].help], [2, RED, RED, true, 'true', null], 'a thicker edge, with a message in words and an icon in the help line\'s place');
  assert.ok(m.fields[1].message.top >= m.fields[1].input.bottom && m.fields[1].message.top - m.fields[1].input.bottom < 12, 'the message is beside its field');
  await type('amount', '75');
  await pickDate(day(-2));
  await tab.click('.acts button');
  await at('/');
  assert.ok((await tab.read(WORDS('main'))).includes(`Test Saving With Scripts $75.00 Updated ${shown(day(-2))} by ${mine.who.name}. Counts toward Test Goal.`), 'Home lists the new saving');
  // From Home, by its buttons, with no fresh load: the goal form keeps a ticked box beside its messages.
  await tab.click('a[href="/goals/add"]');
  await at(ADD_GOAL);
  await answering();
  await type('name', 'Test Goal With Scripts');
  await tab.click('label.pick:not(.off)');
  await tab.click('.acts button');
  await tab.until("document.querySelectorAll('p.e').length === 2", 'the messages to show');
  m = await tab.read(MEASURES);
  assert.deepEqual(m.fields.slice(0, 3).map((f) => [f.value, f.message?.text ?? null]), [['Test Goal With Scripts', null], ['', 'Enter a target amount. Use numbers only.'], ['', 'Enter a target date.']]);
  assert.deepEqual(m.fields[3].picks.map((p) => [p.name, p.ticked, p.off]), [['Test Saving', false, true], ['Test Saving Free', true, false], ['Test Saving With Scripts', false, true]], 'the ticked box is still ticked');
  await type('target', '300');
  await pickDate(day(45));
  await tab.click('.acts button');
  await at('/');
  assert.deepEqual((await goalsOf(mine.householdId)).map((g) => [g.name, g.target_amount]), [['Test Goal', '500.00'], ['Test Goal With Scripts', '300.00']]);
  assert.equal((await linksOf(mine.householdId)).length, 3);
});

test('T68: each of the five forms matches its drawing at 1440 and 390 pixels, measures as set, and does not scroll sideways (R103, R104, R106)', async () => {
  // As drawn: one saving that can be ticked, and one that already counts toward another goal.
  const mine = await visit('sixty-eight', { ticked: false });
  const taken = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Taken' });
  await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Other', savings: [taken] });
  await app.rows('insert into goal_savings (goal_id, saving_id, household_id) select $1, $2, $3 where false', [mine.goalId, mine.savingId, mine.householdId]);
  const bothPicks = [['saving name', 'Test Saving'], ['saving name', 'Test Saving Taken']];
  const forms = [
    { what: 'Add a saving', path: ADD_SAVING, boxes: [['goal name', 'No goal yet']], labels: ['Name of the saving', 'Amount', 'Date the amount was true', 'Counts toward'], buttons: ['Save saving', 'Cancel'] },
    { what: 'Update the balance', path: balanceOf(mine.savingId), boxes: [['saving name', 'Test Saving']], labels: ['Amount', 'Date the amount was true'], buttons: ['Save balance', 'Cancel'] },
    { what: 'Edit the saving', path: editSavingOf(taken), boxes: [['saving name', 'Test Saving Taken'], ['goal name', 'Test Goal Other']], labels: ['Name of the saving', 'Counts toward'], buttons: ['Save changes', 'Cancel'] },
    { what: 'Add a goal', path: ADD_GOAL, boxes: bothPicks, labels: ['Name of the goal', 'Target amount', 'Target date', 'Savings that count toward this goal'], buttons: ['Save goal', 'Cancel'] },
    { what: 'Edit the goal', path: editGoalOf(mine.goalId), boxes: [['goal name', 'Test Goal'], ...bothPicks], labels: ['Name of the goal', 'Target amount', 'Target date', 'Savings that count toward this goal'], buttons: ['Save changes', 'Cancel'] },
  ];
  for (const width of [WIDE, PHONE]) {
    const homeFrame = await frameOf('/', width);
    for (const form of forms) {
      const where = `"${form.what}" at ${width}`;
      const drawn = drawingWords(FORM_DRAWINGS, form.what, form.boxes);
      assert.match(drawn.leads, new RegExp(`^${form.buttons[0]} = Home[^|]*\\| Cancel = Home, with nothing saved \\|`), `${where}: the drawing's two buttons lead to Home`);
      assert.deepEqual(await frameOf(form.path, width), homeFrame, `${where} has the same top bar and navigation as Home`);
      await show(form.path, width);
      const m = await tab.read(MEASURES);
      assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(drawn.words), `${where} differs from its drawing`);
      checkStandards(m, where);
      checkCard(m, width, where);
      assert.deepEqual(m.fields.map((f) => f.labelText), form.labels, `${where}: its fields`);
      assert.deepEqual(m.buttons.map((b) => b.text), form.buttons, `${where}: its buttons, the save button first`);
      for (const field of m.fields) {
        if (field.type !== 'checkbox') assert.ok(field.input.height >= 44, `${where}: "${field.labelText}" is ${field.input.height} pixels tall`);
        if (field.name === 'amount' || field.name === 'target') assert.equal(field.sign, '$', `${where}: a "$" sits in front of "${field.labelText}"`);
        if (field.name === 'date') assert.equal(field.type, 'date');
        if (field.name === 'goal') assert.equal(field.type, 'select-one', 'a list to pick from');
      }
      const picks = m.fields.at(-1).picks;
      if (form.labels.at(-1).startsWith('Savings that count')) {
        assert.deepEqual(picks.map((p) => [p.name, p.ticked, p.off, p.why]), [['Test Saving', false, false, ''], ['Test Saving Taken', false, true, 'Already counts toward another goal']]);
        for (const pick of picks) assert.ok(pick.height >= 44 && Math.abs(pick.width - (m.card.width - 2 * m.card.padding)) <= 1, `${where}: each saving is a full row, 44 pixels tall`);
        await tab.click('label.pick.off');
        assert.equal(await tab.read("document.querySelector('label.pick.off input').checked"), false, 'a saving that counts toward another goal stays unticked when pressed');
      }
      if (width === WIDE) assert.equal(Math.round(m.side.width), 256, 'the navigation is 256 pixels wide');
      else {
        // The phone layout drawn for step 2: the menu on top, closed, and the form directly under it.
        assert.deepEqual([m.side, m.bar, m.panel], [null, null, null]);
        assert.ok(m.menu.height >= 44 && m.main.top - m.top.bottom <= 1 && Math.round(m.card.left) === 16, `${where}: the phone layout of step 2`);
      }
    }
  }
});

test('T69: every color pair meets its figure, every control shows a focus outline, and each form has one filled button, placed first (R105, R106)', async () => {
  const measured = [];
  const edges = [];
  const measure = async (where, filled = 1) => {
    for (const pair of await tab.read(PAIRS)) measured.push({ where, ...pair });
    for (const edge of await tab.read(EDGES)) edges.push({ where, ...edge });
    const m = await tab.read(MEASURES);
    assert.equal(m.controls.filter((c) => c.background === PURPLE).length, filled, `${where}: one filled button`);
    if (m.buttons.length) assert.equal(m.buttons[0].background, PURPLE, `${where}: the filled button is the save button, placed first`);
  };
  const none = await visit('sixty-nine.none', { goal: false });
  for (const width of [WIDE, PHONE]) {
    await show('/', width);
    await measure(`Home with no goal at ${width}`);
    await tabThrough(`Home with no goal at ${width}`);
  }
  const mine = await visit('sixty-nine', { ticked: false });
  const taken = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Taken' });
  await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Other', savings: [taken] });
  for (const width of [WIDE, PHONE]) {
    await show('/', width);
    await measure(`Home at ${width}`);
    await tabThrough(`Home at ${width}`);
  }
  // On a phone, with the menu open, the navigation and "Sign out" are reached too.
  await tab.click('details.menu > summary');
  await tab.until("document.querySelector('details.menu').open", 'the menu to open');
  await measure('Home at 390 with the menu open');
  await tabThrough('Home at 390 with the menu open');
  await mine.visitor.post('/setup-line/dismiss');
  await show('/', WIDE);
  await measure('Home on a later visit');
  for (const [what, path] of [['Add a saving', ADD_SAVING], ['Update the balance', balanceOf(mine.savingId)], ['Edit the saving', editSavingOf(taken)], ['Add a goal', ADD_GOAL], ['Edit the goal', editGoalOf(mine.goalId)]]) {
    for (const width of [WIDE, PHONE]) {
      await show(path, width);
      await measure(`"${what}" at ${width}`);
      await tabThrough(`"${what}" at ${width}`);
    }
    // The same form with every message it can show.
    await show(path, WIDE);
    await tab.read("document.querySelectorAll('.formCard input.in').forEach((el) => { el.value = el.type === 'date' ? '' : el.name === 'name' ? '' : 'abc'; })");
    await tab.click('.acts button');
    await tab.until("Boolean(document.querySelector('p.e'))", 'the messages to show');
    await tab.moveAway();
    await measure(`"${what}" refused`);
    await tabThrough(`"${what}" refused`);
  }
  assert.ok(measured.length >= 60, 'pairs were measured');
  for (const { where, pair, ratio, text } of measured) assert.ok(ratio >= 4.5, `${where}: ${pair} is ${ratio} to 1, on "${text}"`);
  assert.ok(edges.length >= 30, 'the edge of each field and of each bar was measured');
  for (const { where, name, color, ratio } of edges) assert.ok(ratio >= 3, `${where}: ${name} is ${color}, ${ratio} to 1`);
  assert.ok(edges.some((e) => e.name === 'the fill of the bar') && edges.some((e) => e.name === 'the edge of the bar'));
  assert.equal(none.goalId, null);
});
