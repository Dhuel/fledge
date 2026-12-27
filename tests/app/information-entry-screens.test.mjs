// The forms behind setup steps 2 and 3, opened in a real browser. Run `npm run build` first, then `npm run test:app`.
// These are the acceptance tests from 02_Specification/information-entry.md that need a pointer, a key or a screen width.
// It needs Chrome, Chromium or Edge, like the width check. Nothing is sent anywhere but this computer.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startApp, visibleText } from '../helpers/app.mjs';
import { openBrowser } from '../helpers/browser.mjs';
import { addSaving } from '../helpers/savings-stand-in.mjs';

const STEP_2 = '/set-up/saving';
const STEP_3 = '/set-up/goal';
const PURPLE = 'rgb(126, 34, 206)';
const RED = 'rgb(180, 35, 24)';
const WIDE = 1440;
const PHONE = 390;
const AMOUNT_MESSAGE = 'Enter an amount. Use numbers only.';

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

// A day counted from today, on the clock every copy of the app shares.
const day = (offset) => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10); };

const person = (key) => ({ sub: `stand-in-entry-screen-${key}`, email: `entry.screen.${key}@test.example`, email_verified: true, name: `Test Person ${key}` });

// A signed-in person whose household has a name, with the browser signed in as them.
// "saving" also gives the household a saving. "taken" gives it a second saving that already counts toward a goal.
async function visit(state, key) {
  const who = person(key);
  const { householdId } = await ready().invite(who.email);
  await app.rows('update households set name = $2 where id = $1', [householdId, `Test Household ${key}`]);
  const savingId = state === 'named' ? null : await addSaving(app, householdId);
  if (state === 'taken') {
    const takenId = await addSaving(app, householdId, { name: 'Test Saving Taken' });
    const [{ id: goalId }] = await app.rows("insert into goals (household_id, name, target_amount, target_date) values ($1, 'Test Goal One', 500, $2) returning id", [householdId, day(30)]);
    await app.rows('insert into goal_savings (goal_id, saving_id, household_id) values ($1, $2, $3)', [goalId, takenId, householdId]);
  }
  const visitor = app.visitor();
  await visitor.signIn(who);
  await tab.scripts(true);
  await tab.signInAs(visitor);
  return { who, householdId, savingId, visitor };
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
// A date is set through the field itself. The keys a date picker takes depend on the language of the browser.
const pickDate = (value) => tab.read(`(() => { const el = document.querySelector('input[name=date]'); el.value = ${JSON.stringify(value)}; return el.value; })()`);

const savingsOf = (id) => app.rows('select id, name from savings where household_id = $1 order by created_at, id', [id]);
const balancesOf = (id) => app.rows('select amount::text as amount, true_on::text as true_on from saving_balances where household_id = $1 order by entered_at, id', [id]);
const goalsOf = (id) => app.rows('select id, name, target_amount::text as target_amount, target_date::text as target_date from goals where household_id = $1', [id]);
const linksOf = (id) => app.rows('select goal_id, saving_id from goal_savings where household_id = $1', [id]);
const endedOf = async (id) => (await app.rows('select setup_ended_at from households where id = $1', [id]))[0].setup_ended_at;

// The words a drawing on the design record shows, from its trail on. `which` picks among drawings that share a name.
// The drawings show the navigation in an earlier style, so the frame around the form is compared with Home's own.
function drawingWords(name, which = 0) {
  const record = readFileSync('01_Design/screens/3-information-entry.html', 'utf8');
  let start = -1;
  for (let i = 0; i <= which; i += 1) start = record.indexOf(`data-screen="${name}"`, start + 1);
  assert.ok(start > 0, `the design record has drawing ${which + 1} named ${name}`);
  const drawing = record.slice(record.indexOf('>', start) + 1, record.indexOf('<figcaption>', start));
  return { words: visibleText(drawing.slice(drawing.indexOf('<p class="crumb">'))), phone: /class="mk-entry[^"]*\bphone\b/.test(drawing), menuOpen: /<div class="panel">/.test(drawing), refused: /class="in err"/.test(drawing) };
}

// Read in the page: the words on screen, in order. Hidden parts are left out.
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

// Read in the page: the measurements the drawings and the standards set.
// A box to tick is measured by its row, which is its label and is what a person presses.
const MEASURES = `(() => {
  const seen = (el) => el.checkVisibility({ visibilityProperty: true });
  const box = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height, right: b.right, bottom: b.bottom }; };
  const one = (selector) => { const el = [...document.querySelectorAll(selector)].find(seen); return el ? { ...box(el), size: parseFloat(getComputedStyle(el).fontSize) } : null; };
  const controls = [...document.querySelectorAll('a, button, summary, input:not([type=hidden])')].filter(seen).map((el) => {
    const pressed = el.type === 'checkbox' ? el.closest('label') : el;
    const style = getComputedStyle(el);
    return { text: (el.textContent || el.getAttribute('aria-label') || el.name || '').trim(), height: box(pressed).height, background: style.backgroundColor, tag: el.tagName, type: el.type || '' };
  });
  const sizes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript') || !seen(el)) continue;
    sizes.push({ text: node.textContent.trim().slice(0, 40), size: parseFloat(getComputedStyle(el).fontSize) });
  }
  const card = document.querySelector('.formCard');
  const fields = [...document.querySelectorAll('.formCard > .f')].map((el) => {
    const input = el.querySelector('input');
    const label = el.querySelector('.l');
    const style = getComputedStyle(input);
    const help = el.querySelector('p.h');
    const message = el.querySelector('p.e');
    const sign = el.querySelector('.pre');
    return {
      ...box(el), name: input.name, type: input.type, value: input.value, input: box(input), label: box(label), labelText: label.textContent.trim(),
      edge: parseFloat(style.borderTopWidth), border: style.borderTopColor, behind: style.backgroundColor, invalid: input.getAttribute('aria-invalid'), textLeft: box(input).left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
      help: help && seen(help) ? help.textContent.trim() : null,
      message: message && seen(message) ? { ...box(message), text: message.textContent.trim(), color: getComputedStyle(message).color, icon: Boolean(message.querySelector('svg')) && box(message.querySelector('svg')).width > 0 } : null,
      sign: sign ? { ...box(sign), text: sign.textContent } : null,
      picks: [...el.querySelectorAll('label.pick')].map((row) => ({ ...box(row), ticked: row.querySelector('input').checked, off: row.querySelector('input').disabled, why: row.querySelector('.why')?.textContent ?? '' })),
    };
  });
  const buttons = [...document.querySelectorAll('.formCard .acts > *')].map((el) => ({ ...box(el), text: el.textContent.trim(), background: getComputedStyle(el).backgroundColor }));
  return {
    scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, controls, sizes, fields, buttons,
    h1: one('h1'), crumb: one('p.crumb'), side: one('aside.side'), bar: one('.bar'), top: one('header.top'), menu: one('details.menu > summary'), panel: one('details.menu .panel'), main: one('main'),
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
    if (!node.textContent.trim() || el.closest('script, style, svg, template, noscript') || !el.checkVisibility({ visibilityProperty: true })) continue;
    add(el, getComputedStyle(el).color, node.textContent.trim().slice(0, 30));
  }
  // What a person typed into a field is text too.
  for (const el of document.querySelectorAll('input.in')) add(el, getComputedStyle(el).color, 'typed into ' + el.name);
  return [...pairs.values()];
})()`;
// Read in the page: the edge of every typed field, against the color around the field.
const EDGES = `(() => {${CONTRAST}
  return [...document.querySelectorAll('input.in')].map((el) => { const around = behind(el.parentElement); return { name: el.name, edge: getComputedStyle(el).borderTopColor, ratio: ratioOf(over(parse(getComputedStyle(el).borderTopColor), around), around) }; });
})()`;

// Read in the page: the controls a keyboard can reach, and which of them has focus with what outline.
const REACHABLE = "[...document.querySelectorAll('a[href], button, summary, input:not([type=hidden])')].filter((el) => !el.disabled && el.checkVisibility({ visibilityProperty: true }))";
const FOCUSED = `(() => { const el = document.activeElement; if (!el || el === document.body) return null; const style = getComputedStyle(el); return { index: ${REACHABLE}.indexOf(el), name: (el.getAttribute('aria-label') || el.textContent || el.name || '').trim(), style: style.outlineStyle, width: parseFloat(style.outlineWidth) }; })()`;

function checkStandards(m, where) {
  assert.ok(m.scrollWidth <= m.clientWidth + 1, `${where} scrolls sideways: ${m.scrollWidth} in ${m.clientWidth}`);
  assert.ok(m.controls.length > 0, `${where} has controls`);
  for (const control of m.controls) assert.ok(control.height >= 44, `${where}: "${control.text}" is ${control.height} pixels tall`);
  for (const item of m.sizes) assert.ok(item.size >= 12, `${where}: "${item.text}" is ${item.size} pixels`);
}

// R62: the card, the space between its fields, and its buttons.
function checkCard(m, width, where) {
  assert.ok(m.card.width <= 480.5, `${where}: the card is ${m.card.width} pixels wide`);
  assert.equal(Math.round(m.card.width), width === WIDE ? 480 : PHONE - 32, `${where}: the card's width`);
  for (let i = 1; i < m.fields.length; i += 1) assert.equal(Math.round(m.fields[i].top - m.fields[i - 1].bottom), 16, `${where}: "${m.fields[i].labelText}" is 16 pixels under the field before it`);
  for (const field of m.fields) {
    assert.ok(field.label.bottom <= field.input.top + 1, `${where}: the label "${field.labelText}" stays visible above its field`);
    if (field.type !== 'checkbox') assert.ok(Math.abs(field.input.width - (m.card.width - 2 * m.card.padding)) <= 1, `${where}: "${field.labelText}" fills the card`);
  }
  assert.equal(m.buttons[0].background, PURPLE, `${where}: the filled button comes first`);
  for (let i = 1; i < m.buttons.length; i += 1) {
    const [before, button] = [m.buttons[i - 1], m.buttons[i]];
    const sameRow = Math.abs(button.top - before.top) < 2;
    assert.equal(Math.round(sameRow ? button.left - before.right : button.top - before.bottom), 12, `${where}: "${button.text}" is 12 pixels from "${before.text}"`);
    assert.notEqual(button.background, PURPLE, `${where}: "${button.text}" is not filled`);
  }
  assert.equal(m.controls.filter((c) => c.background === PURPLE).length, 1, `${where}: one filled button on the screen`);
}

// R61: the frame around a form is Home's own, at the width in use.
async function frameOf(path, width) {
  await show(path, width);
  if (width === WIDE) return [await tab.read(WORDS('aside.side')), await tab.read(WORDS('.bar'))];
  await tab.click('details.menu > summary');
  await tab.until("document.querySelector('details.menu').open", 'the menu to open');
  return [await tab.read(WORDS('details.menu'))];
}

test('T3: in the browser the date field is a date picker, and the "$" sits in front of what is typed (R11, R12, R13)', async () => {
  await visit('named', 'three');
  for (const width of [WIDE, PHONE]) {
    await show(STEP_2, width);
    const m = await tab.read(MEASURES);
    const [name, amount, date] = m.fields;
    assert.deepEqual([name.value, amount.value, date.value], ['', '', ''], 'all three fields are empty');
    assert.equal(date.type, 'date', 'the browser keeps the field as a date picker');
    assert.equal(await tab.read("typeof document.querySelector('input[name=date]').showPicker"), 'function', 'which has a calendar to open');
    assert.equal(amount.sign.text, '$');
    assert.ok(amount.sign.left >= amount.input.left && amount.sign.right <= amount.textLeft, `at ${width}: the sign is inside the field, in front of the typed figure`);
    assert.ok(amount.sign.top >= amount.input.top && amount.sign.bottom <= amount.input.bottom);
    await type('amount', '1,250.50');
    assert.equal(await tab.read("document.querySelector('input[name=amount]').value"), '1,250.50', 'the sign is not part of what is typed');
  }
});

test('T19: step 2 saves a saving with page scripts switched off (R53)', async () => {
  const { householdId } = await visit('named', 'nineteen');
  await tab.scripts(false);
  await show(STEP_2, WIDE);
  await type('name', 'Test Saving No Scripts');
  await type('amount', '1,250.5');
  assert.equal(await pickDate(day(-1)), day(-1));
  await tab.click('.acts button');
  await at(STEP_3);
  assert.deepEqual((await savingsOf(householdId)).map((s) => s.name), ['Test Saving No Scripts']);
  assert.deepEqual(await balancesOf(householdId), [{ amount: '1250.50', true_on: day(-1) }]);

  // The messages need no page scripts either, and what was typed is still there.
  const second = await visit('named', 'nineteen.second');
  await tab.scripts(false);
  await show(STEP_2, WIDE);
  await type('name', 'Test Saving Refused');
  await type('amount', 'twelve');
  await tab.click('.acts button');
  await tab.until("document.querySelectorAll('p.e').length === 2", 'the messages to show');
  const m = await tab.read(MEASURES);
  assert.deepEqual(m.fields.map((f) => [f.value, f.message?.text ?? null]), [['Test Saving Refused', null], ['twelve', AMOUNT_MESSAGE], ['', 'Enter the date the amount was true.']]);
  assert.equal(await tab.read('location.pathname + location.search'), STEP_2, 'the person stays on the form, and its address holds nothing typed');
  assert.deepEqual(await savingsOf(second.householdId), []);
  await tab.scripts(true);
});

test('T19: step 3 saves a goal, and skips one, with page scripts switched off (R53, R38, R39)', async () => {
  const saved = await visit('saving', 'nineteen.goal');
  await tab.scripts(false);
  await show(STEP_3, WIDE);
  await type('name', 'Test Goal No Scripts');
  await type('target', '5,000');
  await pickDate(day(90));
  await tab.click('label.pick');
  assert.equal(await tab.read("document.querySelector('label.pick input').checked"), true, 'a press on the row ticks its box');
  await tab.click('.acts button');
  await at('/');
  const goals = await goalsOf(saved.householdId);
  assert.deepEqual(goals.map((g) => [g.name, g.target_amount, g.target_date]), [['Test Goal No Scripts', '5000.00', day(90)]]);
  assert.deepEqual(await linksOf(saved.householdId), [{ goal_id: goals[0].id, saving_id: saved.savingId }]);
  assert.notEqual(await endedOf(saved.householdId), null);

  const skipped = await visit('saving', 'nineteen.skip');
  await tab.scripts(false);
  await show(STEP_3, WIDE);
  await type('name', 'Test Goal Not Kept');
  await tab.click('.acts button[value=skip]');
  await at('/');
  assert.deepEqual(await goalsOf(skipped.householdId), [], 'no goal exists');
  assert.notEqual(await endedOf(skipped.householdId), null, 'and setup has ended');
  await tab.scripts(true);
});

test('T16, T31: with page scripts on, a refused save keeps what was typed, and each button of step 3 does its own work (R50, R38, R39)', async () => {
  const first = await visit('named', 'sixteen.scripts');
  await show(STEP_2, WIDE);
  await answering();
  await type('name', 'Test Saving With Scripts');
  await type('amount', '-5');
  await pickDate(day(-2));
  await tab.press('Enter');
  await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
  let m = await tab.read(MEASURES);
  assert.deepEqual(m.fields.map((f) => [f.value, f.message?.text ?? null]), [['Test Saving With Scripts', null], ['-5', AMOUNT_MESSAGE], [day(-2), null]], 'what was typed is still there');
  assert.equal(await tab.read('location.pathname + location.search'), STEP_2);
  await type('amount', '75');
  await tab.click('.acts button');
  await at(STEP_3);
  assert.deepEqual(await balancesOf(first.householdId), [{ amount: '75.00', true_on: day(-2) }]);

  // Step 3 opened by that save, with no fresh load of the page. A refused goal keeps its ticked box.
  await answering();
  await type('name', 'Test Goal With Scripts');
  await tab.click('label.pick');
  await tab.click('.acts button[value=save]');
  await tab.until("document.querySelectorAll('p.e').length === 2", 'the messages to show');
  m = await tab.read(MEASURES);
  assert.deepEqual(m.fields.slice(0, 3).map((f) => [f.value, f.message?.text ?? null]), [['Test Goal With Scripts', null], ['', 'Enter a target amount. Use numbers only.'], ['', 'Enter a target date.']]);
  assert.equal(m.fields[3].picks[0].ticked, true, 'the ticked box is still ticked');
  assert.deepEqual(await goalsOf(first.householdId), []);
  await type('target', '300');
  await pickDate(day(45));
  await tab.click('.acts button[value=save]');
  await at('/');
  const goals = await goalsOf(first.householdId);
  assert.deepEqual(goals.map((g) => [g.name, g.target_amount]), [['Test Goal With Scripts', '300.00']]);
  assert.equal((await linksOf(first.householdId)).length, 1);
  // Home opened with no fresh load, and shows the navigation of a household whose setup has ended.
  assert.equal(await tab.read(WORDS('aside.side nav')), 'Start Home Money Savings Goals Support Settings');

  const second = await visit('saving', 'thirty-one.scripts');
  await show(STEP_3, WIDE);
  await answering();
  await type('name', 'Test Goal Not Kept');
  await tab.click('.acts button[value=skip]');
  await at('/');
  assert.deepEqual(await goalsOf(second.householdId), [], '"Skip for now" saves no goal with page scripts on');
  assert.notEqual(await endedOf(second.householdId), null);
});

test('T17: a refused field has a message with words and an icon, a thicker edge, and no help line (R51)', async () => {
  await visit('named', 'seventeen');
  for (const width of [WIDE, PHONE]) {
    await show(STEP_2, width);
    const plain = (await tab.read(MEASURES)).fields[1];
    assert.deepEqual([plain.edge, plain.invalid, plain.message], [1, null, null]);
    await type('name', 'Test Saving');
    await pickDate(day(-1));
    await tab.click('.acts button');
    await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
    const [name, amount, date] = (await tab.read(MEASURES)).fields;
    assert.equal(amount.message.text, AMOUNT_MESSAGE, 'in words');
    assert.ok(amount.message.icon, 'with an icon');
    assert.equal(amount.edge, 2, 'the edge is thicker');
    assert.equal(amount.border, RED);
    assert.equal(amount.message.color, RED);
    assert.equal(amount.invalid, 'true', 'assistive technology is told');
    assert.equal(amount.help, null, 'the help line is not showing');
    assert.ok(amount.message.top >= amount.input.bottom && amount.message.top - amount.input.bottom < 12, `at ${width}: the message is beside its field`);
    assert.ok(amount.sign.right <= amount.textLeft, 'the sign still sits in front of the typed figure');
    assert.equal(Math.round(amount.input.height), Math.round(plain.input.height), 'the thicker edge does not move the form');
    for (const field of [name, date]) assert.deepEqual([field.edge, field.message, field.help !== null], [1, null, true], `"${field.labelText}" is as it was`);
  }
});

test('T47: both forms, the refused step 2 and step 2 on a phone match their drawings, measure as set, and do not scroll sideways (R60, R61, R62, R63)', async () => {
  const drawn = {
    step2: drawingWords('Add your first saving', 0),
    refused: drawingWords('Add your first saving', 1),
    phone: drawingWords('Add your first saving', 2),
    phoneMenu: drawingWords('Add your first saving', 3),
    step3: drawingWords('Set your first goal', 0),
  };
  assert.deepEqual([drawn.step2.phone, drawn.refused.refused, drawn.phone.phone, drawn.phoneMenu.menuOpen], [false, true, true, true], 'the four drawings of step 2 are the ones expected');

  await visit('named', 'forty-seven');
  for (const width of [WIDE, PHONE]) {
    const homeFrame = await frameOf('/', width);
    assert.deepEqual(await frameOf(STEP_2, width), homeFrame, `at ${width}: step 2 has the same top bar and navigation as Home`);
    await show(STEP_2, width);
    let m = await tab.read(MEASURES);
    assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze((width === WIDE ? drawn.step2 : drawn.phone).words), `step 2 at ${width} differs from its drawing`);
    checkStandards(m, `step 2 at ${width}`);
    checkCard(m, width, `step 2 at ${width}`);
    assert.equal(m.h1.size, 24, 'the heading is 24 pixels');
    assert.deepEqual(m.fields.map((f) => f.labelText), ['Name of the saving', 'Amount', 'Date the amount was true']);
    assert.deepEqual(m.buttons.map((b) => b.text), ['Save and continue', 'Cancel']);
    if (width === WIDE) {
      assert.equal(Math.round(m.side.width), 256, 'the navigation is 256 pixels wide');
      assert.equal(m.top, null, 'the phone menu is not shown on a wide screen');
    } else {
      // The phone drawing: the menu on top, closed, and the form directly under it.
      assert.equal(m.side, null);
      assert.equal(m.bar, null);
      assert.ok(m.menu && m.menu.height >= 44, 'the menu button shows');
      assert.equal(m.panel, null, 'the menu is closed to begin with');
      assert.ok(m.main.top - m.top.bottom <= 1, 'the form starts directly under the top bar');
      assert.equal(Math.round(m.card.left), 16, 'the page has 16 pixels each side');
      // The same screen with the menu open: each row is 44 pixels tall, and the form is still under it.
      await tab.click('details.menu > summary');
      await tab.until("document.querySelector('details.menu').open", 'the menu to open');
      m = await tab.read(MEASURES);
      assert.ok(m.panel, 'the menu is open');
      assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(drawn.phoneMenu.words), 'step 2 with the menu open differs from its drawing');
      assert.ok((await tab.read(WORDS('details.menu .panel'))).endsWith('Test Household forty-seven Test Person forty-seven Sign out'), 'the household and the person sit in the open menu');
      checkStandards(m, 'step 2 at 390 with the menu open');
      await show(STEP_2, width);
    }
    // The refused step 2, as drawn: the amount left empty.
    await type('name', 'Test Saving');
    await pickDate(day(-1));
    await tab.click('.acts button');
    await tab.until("Boolean(document.querySelector('p.e'))", 'the message to show');
    await tab.moveAway();
    m = await tab.read(MEASURES);
    assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(drawn.refused.words), `the refused step 2 at ${width} differs from its drawing`);
    checkStandards(m, `the refused step 2 at ${width}`);
    checkCard(m, width, `the refused step 2 at ${width}`);
  }

  // Step 3, as drawn: one saving that can be ticked, and one that already counts toward another goal.
  await visit('taken', 'forty-seven.goal');
  const step3Words = drawn.step3.words.replace('saving name', 'Test Saving').replace('saving name', 'Test Saving Taken');
  for (const width of [WIDE, PHONE]) {
    const homeFrame = await frameOf('/', width);
    assert.deepEqual(await frameOf(STEP_3, width), homeFrame, `at ${width}: step 3 has the same top bar and navigation as Home`);
    await show(STEP_3, width);
    const m = await tab.read(MEASURES);
    assert.equal(squeeze(await tab.read(WORDS('main'))), squeeze(step3Words), `step 3 at ${width} differs from its drawing`);
    checkStandards(m, `step 3 at ${width}`);
    checkCard(m, width, `step 3 at ${width}`);
    assert.deepEqual(m.fields.map((f) => f.labelText), ['Name of the goal', 'Target amount', 'Target date', 'Savings that count toward this goal']);
    assert.deepEqual(m.buttons.map((b) => b.text), ['Save and finish', 'Skip for now', 'Cancel'], 'three buttons, in this order');
    const picks = m.fields[3].picks;
    assert.deepEqual(picks.map((p) => [p.ticked, p.off, p.why]), [[false, false, ''], [false, true, 'Already counts toward another goal']]);
    for (const pick of picks) assert.ok(pick.height >= 44 && Math.abs(pick.width - (m.card.width - 2 * m.card.padding)) <= 1, 'each saving is a full row, 44 pixels tall');
    // A saving that cannot be ticked stays unticked when it is pressed.
    await tab.click('label.pick.off');
    assert.equal(await tab.read("document.querySelector('label.pick.off input').checked"), false);
  }
});

test('T48: every color pair meets its figure, every control shows a focus outline, and each screen has one filled button (R64, R65)', async () => {
  const measured = [];
  const edges = [];
  const measure = async (where) => {
    for (const pair of await tab.read(PAIRS)) measured.push({ where, ...pair });
    for (const edge of await tab.read(EDGES)) edges.push({ where, ...edge });
    assert.equal((await tab.read(MEASURES)).controls.filter((c) => c.background === PURPLE).length, 1, `${where}: one filled button`);
  };
  // Presses Tab through the whole page, and checks the outline at every stop.
  // A date field takes several presses, one for each of its parts, so the controls reached are counted, not the presses.
  // After a press of a button, Tab starts from that button, leaves the page at its end and comes back in at its top.
  const tabThrough = async (where) => {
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
  };

  await visit('named', 'forty-eight');
  await show(STEP_2, WIDE);
  await measure('step 2');
  await tabThrough('step 2 at 1440');
  await show(STEP_2, PHONE);
  await tabThrough('step 2 at 390');
  await show(STEP_2, WIDE);
  await type('name', 'Test Saving '.padEnd(61, 'x'));
  await type('amount', 'abc');
  await pickDate(day(5));
  await tab.click('.acts button');
  await tab.until("document.querySelectorAll('p.e').length === 3", 'the messages to show');
  await tab.moveAway();
  await measure('step 2 with three messages');
  await tabThrough('step 2 with three messages');

  await visit('taken', 'forty-eight.goal');
  await show(STEP_3, WIDE);
  await measure('step 3');
  await tabThrough('step 3 at 1440');
  await show(STEP_3, PHONE);
  await measure('step 3 at 390');
  await tabThrough('step 3 at 390');
  await show(STEP_3, WIDE);
  await tab.click('.acts button[value=save]');
  await tab.until("document.querySelectorAll('p.e').length === 3", 'the messages to show');
  await tab.moveAway();
  await measure('step 3 with three messages');

  assert.ok(measured.length >= 20, 'pairs were measured');
  for (const { where, pair, ratio, text } of measured) assert.ok(ratio >= 4.5, `${where}: ${pair} is ${ratio} to 1, on "${text}"`);
  assert.ok(edges.length >= 15, 'the edge of each field was measured');
  for (const { where, name, edge, ratio } of edges) assert.ok(ratio >= 3, `${where}: the edge of "${name}" is ${edge}, ${ratio} to 1`);
});
