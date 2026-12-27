// Takes the pictures for the gallery and writes its record, 01_Design/gallery/gallery.json.
// It starts the built app on this computer with a throwaway database and the stand-in for Google, as the app tests do.
// Each built screen is opened in a real browser at 1440 and 390 pixels, and each drawing is cut from its design page.
// The words of the two are then compared, one row for each block of words. Every person and household is made up.
// Run `npm run build` first. Nothing is sent anywhere but this computer.
//
//   node scripts/gallery-capture.mjs
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { startApp } from '../tests/helpers/app.mjs';
import { openBrowser } from '../tests/helpers/browser.mjs';
import { addSaving } from '../tests/helpers/savings-stand-in.mjs';
import { day, endSetup, saves } from '../tests/helpers/set-up-household.mjs';
import { FEATURES, GALLERY_DIR, RECORD, appHashNow, compareBlocks, drawingFragment, hashText, readJson } from './check-gallery.mjs';

const WIDTHS = [1440, 390];
const HEIGHTS = { 1440: 900, 390: 844 };
const PERSON = 'Test Person';
const HOUSEHOLD = 'Test Household';
const OPEN_NOTE = { ready: 'button.q', click: 'button.q', until: "document.querySelector('button.q').getAttribute('aria-expanded') === 'true'" };
const OPEN_MENU = { click: 'details.menu > summary', until: "document.querySelector('details.menu').open" };
const SAVING = 'Test Saving';
const GOAL = 'Test Goal';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shown = (date) => { const [y, m, d] = date.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
// What Home once set up shows for the made-up household: one saving of 250.00, which counts toward a goal of 500.00.
// A label that is drawn more than once has one value, so the saving, the total and the amount still needed are all 250.00.
const HOME_NO_GOAL = { 'saving name': SAVING, 'number of savings': '1 saving', amount: '$250.00', date: shown(day(-1)), name: PERSON };
const HOME = { ...HOME_NO_GOAL, 'goal name': GOAL, 'number of goals': '1 goal', 'target amount': '$500.00', 'target date': shown(day(30)) };

// Each screen: the drawing it was built from, how the built screen is reached, and what fills each dashed box.
const SCREENS = [
  { feature: 'sign-in', states: [
    { id: 'sign-in', name: 'Sign in', snapshot: 'sign-in' },
    { id: 'welcome-new', name: 'Welcome, starting a household', snapshot: 'welcome-new', values: { 'name from Google': PERSON } },
    { id: 'welcome-join', name: 'Welcome, joining a household', snapshot: 'welcome-join', values: { 'name from Google': PERSON, 'household name': HOUSEHOLD } },
    { id: 'not-invited', name: 'Not on the invitation list', snapshot: 'not-invited', values: { 'email from Google': 'gallery.refused@test.example' } },
    { id: 'not-verified', name: 'Address not confirmed by Google', snapshot: 'not-verified', values: { 'email from Google': 'gallery.unverified@test.example' } },
  ] },
  { feature: 'home-first-visit', states: [
    { id: 'home-new', name: 'Home on a first visit, as chosen', household: 'new', path: '/' },
    { id: 'home-note', name: 'Home on a first visit, as chosen, with the note open', household: 'new', path: '/', act: OPEN_NOTE },
    { id: 'home-named', name: 'Home with 1 of 3 steps done, as chosen', household: 'named', path: '/' },
    { id: 'home-saving', name: 'Home with 2 of 3 steps done, as chosen', household: 'saving', path: '/' },
    { id: 'home-phone-menu', name: 'Home on a first visit, as chosen, on a phone with the menu open', household: 'new', path: '/', act: OPEN_MENU, widths: [390] },
    { id: 'name-household', name: 'Name your household', household: 'new', path: '/set-up/household' },
  ] },
  { feature: 'information-entry', states: [
    { id: 'first-saving', name: 'Add your first saving', household: 'named', path: '/set-up/saving' },
    { id: 'first-goal', name: 'Set your first goal', household: 'saving', path: '/set-up/goal', values: { 'saving name': 'Test Saving' } },
    { id: 'entry-name-household', name: 'Name your household', household: 'new', path: '/set-up/household' },
    { id: 'entry-home-named', name: 'Home with 1 of 3 steps done', household: 'named', path: '/' },
    { id: 'entry-home-set-up', name: 'Home once set up', household: 'set-up', path: '/', values: HOME },
    { id: 'entry-home-no-goal', name: 'Home once set up, with no goal yet', household: 'no-goal', path: '/', values: HOME_NO_GOAL },
    { id: 'add-saving', name: 'Add a saving', household: 'no-goal', path: '/savings/add', values: { 'goal name': 'No goal yet' } },
    { id: 'update-balance', name: 'Update the balance', household: 'set-up', path: ({ savingId }) => `/savings/${savingId}/balance`, values: { 'saving name': SAVING } },
    { id: 'edit-saving', name: 'Edit the saving', household: 'set-up', path: ({ savingId }) => `/savings/${savingId}/edit`, values: { 'saving name': SAVING, 'goal name': GOAL } },
    { id: 'add-goal', name: 'Add a goal', household: 'pick', path: '/goals/add', values: { 'saving name': SAVING } },
    { id: 'edit-goal', name: 'Edit the goal', household: 'pick', path: ({ goalId }) => `/goals/${goalId}/edit`, values: { 'saving name': SAVING, 'goal name': GOAL } },
  ] },
  { feature: 'home-set-up', states: [
    { id: 'home-set-up', name: 'Home once set up', household: 'set-up', path: '/', values: HOME },
    { id: 'home-no-goal', name: 'Home once set up, with no goal yet', household: 'no-goal', path: '/', values: HOME_NO_GOAL },
    { id: 'home-later', name: 'Home once set up, on a later visit', household: 'later', path: '/', values: HOME },
  ] },
];

// The blocks of words inside one element, in reading order. A block is an element that holds words of its own.
const BLOCKS = `(root) => {
  const out = [];
  const kindOf = (el) => {
    const tag = el.closest('button, summary, a, h1, h2, h3, h4, label')?.tagName ?? '';
    return /^H\\d$/.test(tag) ? 'Heading' : tag === 'BUTTON' || tag === 'SUMMARY' ? 'Button' : tag === 'A' ? 'Link' : tag === 'LABEL' ? 'Label' : 'Text';
  };
  // The words of an element. Two parts that would run together, such as a name and its tag, get a space between them.
  const words = (el) => {
    let said = '';
    for (const node of el.childNodes) {
      const part = node.nodeType === 3 ? node.textContent : node.nodeType === 1 && !/^(script|style|svg|template)$/i.test(node.tagName) ? words(node) : '';
      if (said && part && /[\\p{L}\\p{N}]$/u.test(said) && /^[\\p{L}\\p{N}]/u.test(part)) said += ' ';
      said += part;
    }
    return said;
  };
  const walk = (el) => {
    if (/^(script|style|svg|template)$/i.test(el.tagName) || !el.checkVisibility({ visibilityProperty: true })) return;
    // A list to pick from shows the option that is picked.
    if (el.tagName === 'SELECT') { if (el.selectedOptions[0]) out.push({ kind: 'Text', text: el.selectedOptions[0].textContent }); return; }
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { out.push({ kind: kindOf(el), text: words(el) }); return; }
    for (const child of el.children) walk(child);
  };
  walk(root);
  return out;
}`;

// Leaves one drawing alone at the top left of its design page, at the size it was drawn, and reads its words.
const ISOLATE = (name) => `(() => {
  const el = document.querySelector('[data-screen=${JSON.stringify(name)}]');
  if (!el) return null;
  // Each dashed box is marked while the words are read, so its label is never taken for a word of the drawing.
  const boxes = [...el.querySelectorAll('.ph')].map((box) => [box, box.textContent]);
  for (const [box, label] of boxes) box.textContent = '\u27E6' + label.trim() + '\u27E7';
  const blocks = (${BLOCKS})(el);
  for (const [box, label] of boxes) box.textContent = label;
  const box = el.getBoundingClientRect();
  el.style.boxSizing = 'border-box'; el.style.width = box.width + 'px'; el.style.flex = 'none'; el.style.margin = '0';
  for (let at = el; at !== document.body; at = at.parentElement) {
    for (const other of at.parentElement.children) if (other !== at) other.style.display = 'none';
    if (at !== el) at.style.cssText += ';margin:0;padding:0;border:0;overflow:visible;box-shadow:none;max-width:none;display:block;position:static';
  }
  document.body.style.cssText += ';margin:0;padding:0';
  window.scrollTo(0, 0);
  const now = el.getBoundingClientRect();
  // A phone drawing sits at the left of a wide frame. The picture stops where the drawing does.
  let right = now.left;
  for (const part of el.querySelectorAll('*')) {
    const box = part.getBoundingClientRect();
    if (box.width && box.height && part.checkVisibility({ visibilityProperty: true })) right = Math.max(right, box.right);
  }
  const width = Math.min(Math.ceil(now.width), Math.ceil(right - now.left) + 1);
  return { blocks, marked: [...new Set(boxes.map(([, label]) => label.trim()))], x: now.left, y: now.top, width, height: Math.ceil(now.height) };
})()`;

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

async function main() {
  const { features } = readJson(FEATURES);
  mkdirSync(GALLERY_DIR, { recursive: true });
  for (const file of readdirSync(GALLERY_DIR)) if (file.endsWith('.png')) rmSync(`${GALLERY_DIR}/${file}`);
  const app = await startApp();
  let browser = null;
  let server = null;
  try {
    browser = await openBrowser();
    const tab = await browser.page();

    // The sign-in screens are saved as the app answered them, because each follows a sign-in that cannot be repeated.
    const saved = {};
    const person = (key, verified = true) => ({ sub: `stand-in-gallery-${key}`, email: `gallery.${key}@test.example`, email_verified: verified, name: PERSON });
    saved['sign-in'] = await app.visitor().open('/sign-in');
    await app.invite(person('one').email);
    saved['welcome-new'] = (await app.visitor().signIn(person('one'))).landed;
    const owner = await app.invite('gallery.owner@test.example');
    await app.rows('update households set name = $2 where id = $1', [owner.householdId, HOUSEHOLD]);
    await app.invite(person('two').email, { name: HOUSEHOLD });
    saved['welcome-join'] = (await app.visitor().signIn(person('two'))).landed;
    saved['not-invited'] = (await app.visitor().signIn(person('refused'))).landed;
    await app.invite(person('unverified').email);
    saved['not-verified'] = (await app.visitor().signIn(person('unverified', false))).landed;
    server = createServer(async (req, res) => {
      const id = new URL(req.url, 'http://localhost').pathname.match(/^\/snapshot\/([a-z-]+)\.html$/)?.[1];
      if (id && saved[id]) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(saved[id].html.replace(/<script\b[\s\S]*?<\/script>/gi, '')); return; }
      try {
        const reply = await fetch(app.origin + req.url);
        res.writeHead(reply.status, { 'content-type': reply.headers.get('content-type') ?? 'application/octet-stream' });
        res.end(Buffer.from(await reply.arrayBuffer()));
      } catch { res.writeHead(502); res.end(); }
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    const snapshots = `http://127.0.0.1:${server.address().port}/snapshot/`;

    // One household in each state Home can be in, with a signed-in member.
    const members = {};
    for (const kind of ['new', 'named', 'saving']) {
      const who = { ...person(kind), name: PERSON };
      const { householdId } = await app.invite(who.email);
      if (kind !== 'new') await app.rows('update households set name = $2 where id = $1', [householdId, HOUSEHOLD]);
      if (kind === 'saving') await addSaving(app, householdId);
      const visitor = app.visitor();
      await visitor.signIn(who);
      members[kind] = visitor;
    }
    // Households whose setup has ended. `ids` holds the saving and the goal each form is opened for.
    //   set-up:  one saving, which counts toward the goal.
    //   no-goal: one saving, and the goal was skipped.
    //   later:   as set-up, after "Dismiss".
    //   pick:    a goal with no saving, one saving that is free, and one that counts toward a second goal.
    const ids = {};
    for (const kind of ['set-up', 'no-goal', 'later', 'pick']) {
      const who = { ...person(kind), name: PERSON };
      const { householdId } = await app.invite(who.email);
      await app.rows('update households set name = $2 where id = $1', [householdId, HOUSEHOLD]);
      const visitor = app.visitor();
      await visitor.signIn(who);
      const [{ id: personId }] = await app.rows('select id from people where email = $1', [who.email]);
      ids[kind] = await endSetup(app, householdId, personId, { goal: kind !== 'no-goal', saving: SAVING, amount: '250', goalName: GOAL, target: '500', ticked: kind !== 'pick' });
      if (kind === 'pick') {
        const taken = await saves.addSaving(app, personId, householdId, { name: SAVING });
        await saves.addGoal(app, personId, householdId, { name: GOAL, savings: [taken] });
      }
      if (kind === 'later') await visitor.post('/setup-line/dismiss');
      members[kind] = visitor;
    }

    const record = { captured: today(), appHash: appHashNow(), features: [] };
    for (const { feature: id, states } of SCREENS) {
      const feature = features.find((f) => f.id === id);
      const designFile = `01_Design/${feature.design}`;
      const designHtml = readFileSync(designFile, 'utf8');
      const out = { id, states: [] };
      for (const state of states) {
        const widths = state.widths ?? WIDTHS;
        const values = { 'name from Google': PERSON, 'household name': state.household === 'new' ? '' : HOUSEHOLD, ...(state.values ?? {}) };
        const pictures = {};
        const sizes = {};
        const fits = {};
        let built = null;
        for (const width of widths) {
          await tab.scripts(true);
          if (state.snapshot) { await tab.signInAs({ cookies: new Map(), origin: app.origin }); } else await tab.signInAs(members[state.household]);
          await tab.size(width, HEIGHTS[width]);
          await tab.open(state.snapshot ? `${snapshots}${state.snapshot}.html` : app.origin + (typeof state.path === 'function' ? state.path(ids[state.household]) : state.path));
          await tab.until("document.readyState === 'complete'", 'the page to load');
          await tab.until('document.fonts.status === "loaded"', 'the typeface to load');
          if (state.act) {
            if (state.act.ready) await tab.until(`(() => { const q = document.querySelector(${JSON.stringify(state.act.ready)}); return Boolean(q) && Object.keys(q).some((k) => k.startsWith('__react')); })()`, 'the page scripts to start');
            await tab.click(state.act.click);
            await tab.until(state.act.until, `${state.id} to open`);
          }
          await tab.moveAway();
          const page = await tab.read(`({ blocks: (${BLOCKS})(document.body), wide: document.documentElement.scrollWidth, shown: document.documentElement.clientWidth, tall: document.documentElement.scrollHeight })`);
          fits[width] = page.wide <= page.shown;
          if (page.tall > HEIGHTS[width]) await tab.size(width, page.tall);
          sizes[width] = [width, Math.max(HEIGHTS[width], page.tall)];
          pictures[width] = `${state.id}.${width}.png`;
          await tab.picture(`${GALLERY_DIR}/${pictures[width]}`);
          built ??= page.blocks;
        }

        await tab.signInAs({ cookies: new Map(), origin: app.origin });
        await tab.size(1440, 900);
        await tab.open(pathToFileURL(resolve(designFile)).href);
        await tab.until('document.fonts.status === "loaded"', 'the typeface to load');
        const drawn = await tab.read(ISOLATE(state.name));
        if (!drawn) throw new Error(`${designFile} has no drawing named "${state.name}".`);
        await tab.size(Math.max(1440, drawn.width + 8), Math.max(900, drawn.height + 8));
        pictures.drawing = `${state.id}.drawing.png`;
        await tab.picture(`${GALLERY_DIR}/${pictures.drawing}`, { x: drawn.x, y: drawn.y, width: drawn.width, height: drawn.height });

        // A label that was marked in the drawing is filled by its mark. Any other is filled wherever its words stand.
        const rows = compareBlocks(drawn.blocks, built, Object.fromEntries(Object.entries(values).map(([label, value]) => [drawn.marked.includes(label) ? `\u27E6${label}\u27E7` : label, value])));
        out.states.push({ id: state.id, name: state.name, drawingHash: hashText(drawingFragment(designHtml, state.name)), pictures, sizes: { drawing: [drawn.width, drawn.height], ...sizes }, fits, rows });
        const differ = rows.filter((r) => r.status !== 'same').length;
        console.log(`${state.id}: ${rows.length} rows, ${differ} different`);
      }
      record.features.push(out);
    }
    writeFileSync(RECORD, JSON.stringify(record, null, 2) + '\n');
    console.log(`Wrote ${RECORD}. Now run: npm run build:design`);
  } finally {
    if (server) server.close();
    if (browser) await browser.close();
    await app.stop();
  }
}

main().catch((error) => { console.error(error.message); process.exit(1); });
