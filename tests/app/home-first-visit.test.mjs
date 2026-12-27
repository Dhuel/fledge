// Home on a first visit and naming the household, as the built app does them.
// Run `npm run build` first, then `npm run test:app`.
// These are acceptance tests from 02_Specification/home-first-visit.md, part 4. Each name starts with its number there.
// Google is a stand-in, the database is a throwaway one on this computer, and every address is a plain test address.
// The tests that need a real browser are in home-first-visit-screens.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, visibleText } from '../helpers/app.mjs';
import { addSaving } from '../helpers/savings-stand-in.mjs';

let app = null;
let failure = null;

before(async () => {
  try { app = await startApp(); } catch (error) { failure = error; }
}, { timeout: 240000 });

after(async () => { if (app) await app.stop(); });

const ready = () => { if (failure) throw failure; return app; };

const FORM = '/set-up/household';
const STEP_2 = '/set-up/saving';
const STEP_3 = '/set-up/goal';
const SETTINGS = '/settings';
const NOT_BUILT = 'This page is not built yet.';
const HELP_LINE = 'The name everyone in the household will see. It can be changed later in Settings.';
const EMPTY_MESSAGE = 'Enter a name for your household.';
const LONG_MESSAGE = 'Use 60 characters or fewer.';

// What the stand-in for Google answers for one person.
const person = (key) => ({ sub: `stand-in-home-${key}`, email: `home.${key}@test.example`, email_verified: true, name: `Test Person ${key}` });
const idOf = async (who) => (await ready().rows('select id from people where email = $1', [who.email]))[0].id;
const nameOf = async (householdId) => (await ready().rows('select name from households where id = $1', [householdId]))[0].name;
const changesOf = (householdId) => ready().rows('select * from change_log where household_id = $1 order by changed_at, id', [householdId]);

// The first person of a new household, signed in. The household has no name unless one is given.
async function starter(key, name = null) {
  const who = person(key);
  const { householdId } = await ready().invite(who.email);
  if (name) await app.rows('update households set name = $2 where id = $1', [householdId, name]);
  const visitor = app.visitor();
  const { landed } = await visitor.signIn(who);
  return { who, visitor, householdId, landed, personId: await idOf(who) };
}

// A person invited to a household that exists, signed in.
async function joiner(key, householdId) {
  const who = person(key);
  await ready().rows('insert into invitations (email, household_id) values ($1, $2)', [who.email, householdId]);
  const visitor = app.visitor();
  const { landed } = await visitor.signIn(who);
  return { who, visitor, householdId, landed, personId: await idOf(who) };
}

// Home in each of the three states a person sees before setup ends. The saving is written straight to its table.
async function homeIn(state, key) {
  const name = state === 'new' ? null : `Test Household ${key}`;
  const made = await starter(key, name);
  if (state === 'saving') await addSaving(app, made.householdId);
  return { ...made, name, home: await made.visitor.open('/') };
}

const STATES = ['new', 'named', 'saving'];

// The three steps as Home lists them.
function stepsOf(html) {
  const list = html.match(/<ol class="steps"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '';
  return [...list.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)].map(([, attributes, inner]) => ({
    current: /aria-current="step"/.test(attributes),
    outlined: /class="[^"]*\bcurrent\b/.test(attributes),
    title: visibleText(inner.match(/<p class="stepName"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''),
    done: visibleText(inner.match(/<span class="good"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? '') === 'Done',
    tick: /<span class="good"[^>]*><svg\b/.test(inner),
    buttons: [...inner.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, a, text]) => ({ text: visibleText(text), href: a.match(/\bhref="([^"]*)"/)?.[1], filled: /class="[^"]*\bpri\b/.test(a) })),
  }));
}

// The navigation beside the page: its groups, and each item with its label and whether it is a link.
function navOf(html) {
  const side = html.match(/<aside class="side"[^>]*>([\s\S]*?)<\/aside>/)?.[1] ?? '';
  const groups = [...side.matchAll(/<p class="gh"[^>]*>([\s\S]*?)<\/p>/g)].map(([, text]) => visibleText(text));
  const items = [...side.matchAll(/<(a|span) class="nav\b[^"]*"([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, attributes, inner]) => ({
    name: visibleText(inner.replace(/<span class="pill"[\s\S]*$/, '')),
    label: visibleText(inner.match(/<span class="pill"[^>]*>([\s\S]*)$/)?.[1] ?? ''),
    link: tag === 'a' ? attributes.match(/\bhref="([^"]*)"/)?.[1] : null,
    inView: /aria-current="page"/.test(attributes),
  }));
  return { groups, items };
}

const barOf = (html) => visibleText(html.match(/<div class="bar"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '');
const fieldOf = (html) => html.match(/<input\b[^>]*\bname="name"[^>]*>/)?.[0] ?? '';
const typedIn = (html) => (fieldOf(html).match(/\bvalue="([^"]*)"/)?.[1] ?? '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const buttonsOf = (html) => [...(html.match(/<div class="acts"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '').matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, a, text]) => ({ text: visibleText(text), tag, href: a.match(/\bhref="([^"]*)"/)?.[1] }));
const messageOf = (html) => html.match(/<p class="e"[^>]*>([\s\S]*?)<\/p>/)?.[0] ?? '';

test('T1: a visitor with no session is sent to the sign-in screen from Home and from the form (R1)', async () => {
  const visitor = ready().visitor();
  assert.equal((await visitor.open('/')).path, '/sign-in');
  assert.equal((await visitor.open(FORM)).path, '/sign-in');
  const sent = await visitor.post(FORM, { name: 'Test Household Nobody' });
  assert.ok(sent.status === 403 || sent.headers.get('location')?.endsWith('/sign-in'), 'and a save with no session saves nothing');
  assert.deepEqual(await app.rows("select 1 from households where name = 'Test Household Nobody'"), []);
});

test('T2: a household with no name sees the first-visit Home, with step 1 current (R2, R4, R7, R8)', async () => {
  const { home } = await homeIn('new', 'two');
  assert.equal(home.status, 200);
  assert.match(home.html, /<h1\b[^>]*>Home<\/h1>/, 'the title');
  assert.match(home.html, /<h2\b[^>]*>Set up<\/h2>/, 'the Set up heading');
  assert.match(home.html, /<button\b[^>]*aria-label="More about setup"[^>]*>[\s\S]*?\?[\s\S]*?<\/button>/, 'the "?" button');
  const steps = stepsOf(home.html);
  assert.deepEqual(steps.map((s) => s.title), ['1. Name your household', '2. Add your first saving', '3. Set your first goal']);
  assert.deepEqual(steps.map((s) => s.current), [true, false, false], 'step 1 is the current step, and no other');
});

test('T3: each step has its button, one button is filled, and only step 1 is marked as current (R9, R10)', async () => {
  const { home } = await homeIn('new', 'three');
  const steps = stepsOf(home.html);
  assert.deepEqual(steps.map((s) => s.buttons.map((b) => b.text)), [['Name your household'], ['Add a saving'], ['Set a goal']]);
  assert.deepEqual(steps.map((s) => s.buttons.map((b) => b.filled)), [[true], [false], [false]]);
  assert.equal((home.html.match(/class="[^"]*\bpri\b[^"]*"/g) ?? []).length, 1, 'the only filled button on the screen');
  assert.deepEqual(steps.map((s) => s.outlined), [true, false, false], 'the thicker outline is on the current step');
  assert.equal((home.html.match(/aria-current="step"/g) ?? []).length, 1, 'assistive technology reads one step as current');
  assert.ok(steps.every((s) => !s.done));
});

test('T4: with a name and no saving, step 1 shows Done and Change, and step 2 is current (R3, R4, R11)', async () => {
  const { home } = await homeIn('named', 'four');
  const steps = stepsOf(home.html);
  assert.deepEqual(steps.map((s) => s.done), [true, false, false]);
  assert.ok(steps[0].tick, 'Done has a tick');
  assert.deepEqual(steps.map((s) => s.buttons.map((b) => b.text)), [['Change'], ['Add a saving'], ['Set a goal']], 'Change takes the place of the first button');
  assert.deepEqual(steps.map((s) => s.current), [false, true, false]);
  assert.deepEqual(steps.map((s) => s.buttons[0].filled), [false, true, false], 'step 2 has the only filled button');
  assert.equal((home.html.match(/class="[^"]*\bpri\b[^"]*"/g) ?? []).length, 1);
});

test('T5: with a name and a saving, steps 1 and 2 show Done and Change, and step 3 is current (R3, R4, R11)', async () => {
  const { home } = await homeIn('saving', 'five');
  const steps = stepsOf(home.html);
  assert.deepEqual(steps.map((s) => s.done), [true, true, false]);
  assert.deepEqual(steps.map((s) => s.buttons.map((b) => b.text)), [['Change'], ['Change'], ['Set a goal']]);
  assert.deepEqual(steps.map((s) => s.current), [false, false, true]);
  assert.deepEqual(steps.map((s) => s.buttons[0].filled), [false, false, true]);
  assert.equal((home.html.match(/aria-current="step"/g) ?? []).length, 1, 'exactly one step is current');
});

test('T6: a person invited to a household that has a name is not asked for one (R5)', async () => {
  const first = await starter('six.first', 'Test Household Six');
  const { landed, visitor } = await joiner('six.second', first.householdId);
  assert.equal(landed.path, '/welcome');
  assert.match(landed.text, /Welcome to Test Household Six/);
  assert.doesNotMatch(landed.html, new RegExp(`href="${FORM}"`), 'the welcome screen does not lead to the form');
  assert.doesNotMatch(landed.text, /Name your household/);
  const home = await visitor.open('/');
  const steps = stepsOf(home.html);
  assert.equal(steps[0].done, true, 'step 1 shows Done');
  assert.deepEqual(steps[0].buttons.map((b) => b.text), ['Change']);
  assert.equal(steps[1].current, true);
});

test('T7: Home holds no count of steps, no tag on a step and no field to type in (R12, R13)', async () => {
  for (const state of STATES) {
    const { home } = await homeIn(state, `seven.${state}`);
    const body = visibleText(home.html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '');
    assert.ok(body.startsWith('Home Set up'), state);
    assert.doesNotMatch(body, /\d\s+of\s+\d|\bof 3\b|\bsteps?\b.*\bdone\b|\bNext\b|\bCurrent\b|\bNow\b/i, `${state}: no count and no tag`);
    assert.doesNotMatch(home.html, /<(input|textarea|select)\b/i, `${state}: no field`);
    assert.doesNotMatch(home.html, /role="progressbar"|<progress\b/i, `${state}: no progress bar`);
  }
});

test('T8: the top bar shows the person\'s name and Sign out, and the household name once it has one (R14)', async () => {
  const { who, visitor, householdId, home } = await homeIn('new', 'eight');
  assert.equal(barOf(home.html), `${who.name} Sign out`);
  await app.rows('update households set name = $2 where id = $1', [householdId, 'Test Household Eight']);
  const named = await visitor.open('/');
  assert.equal(barOf(named.html), `Test Household Eight ${who.name} Sign out`);
  assert.doesNotMatch(home.html, /Test Household/, 'no household name showed the first time');
});

test('T12: with no saving, Savings and Goals carry "Set up" and are not links, and Home is the page in view (R20, R21, R22)', async () => {
  for (const state of ['new', 'named']) {
    const { home } = await homeIn(state, `twelve.${state}`);
    const nav = navOf(home.html);
    assert.deepEqual(nav.groups, ['Start', 'Money', 'Support'], 'grouped as drawn');
    assert.deepEqual(nav.items, [
      { name: 'Home', label: '', link: '/', inView: true },
      { name: 'Savings', label: 'Set up', link: null, inView: false },
      { name: 'Goals', label: 'Set up', link: null, inView: false },
      { name: 'Settings', label: '', link: SETTINGS, inView: false },
    ], state);
  }
});

test('T13: with a saving and no goal, Savings is a link with no label, and Goals still carries "Set up" (R21, R22)', async () => {
  const { home, visitor } = await homeIn('saving', 'thirteen');
  const nav = navOf(home.html);
  assert.deepEqual(nav.items.slice(1, 3), [
    { name: 'Savings', label: '', link: '/savings', inView: false },
    { name: 'Goals', label: 'Set up', link: null, inView: false },
  ]);
  const savings = await visitor.open('/savings');
  assert.equal(savings.status, 200, 'the link leads somewhere');
  assert.ok(savings.text.includes(NOT_BUILT));
});

test('T15: Sign out ends the session and returns to the sign-in screen (R24)', async () => {
  const { visitor, home } = await homeIn('new', 'fifteen');
  assert.match(home.html, /<form\b[^>]*action="\/sign-out"[^>]*method="post"[^>]*>\s*<button\b[^>]*>Sign out<\/button>/);
  const out = await visitor.post('/sign-out');
  assert.equal(out.status, 303);
  assert.equal(new URL(out.headers.get('location'), app.origin).pathname, '/sign-in');
  assert.equal((await visitor.open('/')).path, '/sign-in');
  assert.equal((await visitor.open(FORM)).path, '/sign-in');
});

test('T16: "Name your household" on Home and on the welcome screen opens the step 1 form, with an empty field (R25, R26, R27, R28, R29)', async () => {
  const { visitor, landed, home } = await homeIn('new', 'sixteen');
  assert.equal(stepsOf(home.html)[0].buttons[0].href, FORM, 'from Home');
  assert.match(landed.html, new RegExp(`<a\\b[^>]*href="${FORM}"[^>]*>Name your household</a>`), 'from the welcome screen');
  const form = await visitor.open(FORM);
  assert.equal(form.status, 200);
  assert.match(form.html, /<p class="crumb"[^>]*>Home \/ Set up \/ Step 1 of 3<\/p>/, 'the trail');
  assert.match(form.html, /<h1\b[^>]*>Name your household<\/h1>/, 'the heading');
  const id = fieldOf(form.html).match(/\bid="([^"]*)"/)?.[1];
  assert.ok(id, 'the field has an identifier');
  assert.match(form.html, new RegExp(`<label\\b[^>]*for="${id}"[^>]*>Household name</label>`), 'a label that stays visible, tied to the field');
  assert.equal((form.html.match(/<input\b(?![^>]*type="hidden")[^>]*>/g) ?? []).length, 1, 'one field');
  assert.doesNotMatch(fieldOf(form.html), /placeholder=/, 'the label is not a hint inside the field');
  assert.ok(form.text.includes(HELP_LINE), 'the line under the field');
  assert.equal(typedIn(form.html), '', 'the field is empty on a first visit');
  assert.deepEqual(buttonsOf(form.html), [{ text: 'Save and continue', tag: 'button', href: undefined }, { text: 'Cancel', tag: 'a', href: '/' }]);
  assert.equal(messageOf(form.html), '', 'no message before anything is sent');
});

test('T17: "Save and continue" saves the name and opens step 2, and Home then shows step 1 as Done (R30, R3)', async () => {
  const { visitor, householdId } = await homeIn('new', 'seventeen');
  const after = await visitor.submit(await visitor.open(FORM), { name: 'Test Household Seventeen' });
  assert.equal(after.sent, 303);
  assert.equal(after.path, STEP_2, 'step 2 opens');
  assert.equal(await nameOf(householdId), 'Test Household Seventeen');
  const home = await visitor.open('/');
  assert.deepEqual(stepsOf(home.html).map((s) => s.done), [true, false, false]);
  assert.equal(stepsOf(home.html)[1].current, true);
});

test('T18: "Cancel" returns to Home, saves nothing and records nothing (R31)', async () => {
  const { visitor, householdId } = await homeIn('new', 'eighteen');
  const form = await visitor.open(FORM);
  const cancel = buttonsOf(form.html).find((b) => b.text === 'Cancel');
  assert.equal(cancel.tag, 'a', 'Cancel is a link, so what was typed is never sent');
  const home = await visitor.open(cancel.href);
  assert.equal(home.path, '/');
  assert.match(home.html, /<h1\b[^>]*>Home<\/h1>/);
  assert.equal(await nameOf(householdId), null);
  assert.deepEqual(await changesOf(householdId), []);
});

test('T19: "Change" opens the form holding the saved name, and "Cancel" leaves the name as it was (R29, R31)', async () => {
  const { visitor, householdId } = await homeIn('new', 'nineteen');
  await visitor.submit(await visitor.open(FORM), { name: 'Test Household Nineteen' });
  const home = await visitor.open('/');
  const change = stepsOf(home.html)[0].buttons[0];
  assert.deepEqual([change.text, change.href], ['Change', FORM]);
  const form = await visitor.open(change.href);
  assert.equal(typedIn(form.html), 'Test Household Nineteen', 'the form holds the saved name');
  const back = await visitor.open(buttonsOf(form.html).find((b) => b.text === 'Cancel').href);
  assert.equal(back.path, '/');
  assert.equal(await nameOf(householdId), 'Test Household Nineteen');
  assert.equal((await changesOf(householdId)).length, 1, 'only the first save is on record');
});

test('T20: spaces at the start and the end of a name are removed, and spaces inside it are kept (R32)', async () => {
  const { visitor, householdId } = await homeIn('new', 'twenty');
  const after = await visitor.submit(await visitor.open(FORM), { name: '   Test  Household  Twenty   ' });
  assert.equal(after.path, STEP_2);
  assert.equal(await nameOf(householdId), 'Test  Household  Twenty');
  assert.equal((await changesOf(householdId))[0].after, 'Test  Household  Twenty');
});

test('T21: a name left empty, or made only of spaces, is not saved, and the message shows in words with an icon (R33, R36)', async () => {
  const { visitor, householdId } = await homeIn('new', 'twenty-one');
  for (const typed of ['', '     ']) {
    const after = await visitor.submit(await visitor.open(FORM), { name: typed });
    assert.equal(after.path, FORM, 'the person stays on the form');
    assert.match(after.html, /<h1\b[^>]*>Name your household<\/h1>/);
    const message = messageOf(after.html);
    assert.equal(visibleText(message), EMPTY_MESSAGE, 'in words');
    assert.match(message, /<svg\b/, 'with an icon');
    const field = fieldOf(after.html);
    assert.match(field, /aria-invalid="true"/, 'the field is marked for assistive technology');
    assert.match(field, /class="[^"]*\berr\b/, 'and has the thicker edge');
    const messageId = message.match(/\bid="([^"]*)"/)?.[1];
    assert.ok(messageId && new RegExp(`aria-describedby="[^"]*\\b${messageId}\\b`).test(field), 'the message is tied to the field');
    assert.equal(typedIn(after.html), typed, 'what was typed is still there (R35)');
  }
  assert.equal(await nameOf(householdId), null);
  assert.deepEqual(await changesOf(householdId), []);
});

test('T22: a name of 61 characters is refused with what was typed still there, and one of 60 is saved (R34, R35)', async () => {
  const { visitor, householdId } = await homeIn('new', 'twenty-two');
  const tooLong = 'Test Household '.padEnd(61, 'x');
  const refused = await visitor.submit(await visitor.open(FORM), { name: tooLong });
  assert.equal(refused.path, FORM);
  assert.equal(visibleText(messageOf(refused.html)), LONG_MESSAGE);
  assert.equal(typedIn(refused.html), tooLong, 'the typed text is still in the field');
  assert.equal(await nameOf(householdId), null);
  const fits = tooLong.slice(0, 60);
  const saved = await visitor.submit(refused, { name: fits });
  assert.equal(saved.path, STEP_2);
  assert.equal(await nameOf(householdId), fits);
  assert.equal((await changesOf(householdId)).length, 1);
});

test('T25: a request to save a name that comes from another site is refused (R38)', async () => {
  const { visitor, householdId } = await homeIn('new', 'twenty-five');
  const form = await visitor.open(FORM);
  for (const origin of ['https://elsewhere.example', app.origin.replace('127.0.0.1', 'localhost'), 'null', null]) {
    const sent = await visitor.submit(form, { name: 'Test Household Elsewhere' }, { origin });
    assert.equal(sent.sent, 403, `refused from ${origin}`);
  }
  assert.equal(await nameOf(householdId), null, 'no name is saved');
  assert.deepEqual(await changesOf(householdId), []);
  assert.equal((await visitor.submit(form, { name: 'Test Household Here' })).path, STEP_2, 'the same request from the app itself is accepted');
});

test('T26: two members each save a name, the second is the one kept, and the record holds both (R39, R40)', async () => {
  const first = await starter('twenty-six.first');
  const second = await joiner('twenty-six.second', first.householdId);
  await first.visitor.submit(await first.visitor.open(FORM), { name: 'Test Household First' });
  const form = await second.visitor.open(FORM);
  assert.equal(typedIn(form.html), 'Test Household First', 'the second member sees the name the first one saved');
  const after = await second.visitor.submit(form, { name: 'Test Household Second' });
  assert.equal(after.path, '/');
  assert.equal(await nameOf(first.householdId), 'Test Household Second');
  assert.deepEqual((await changesOf(first.householdId)).map((c) => [c.person_id, c.after]), [[first.personId, 'Test Household First'], [second.personId, 'Test Household Second']]);
});

test('T27: a household named once and then renamed has two rows on record (R40)', async () => {
  const { visitor, householdId, personId } = await homeIn('new', 'twenty-seven');
  const started = new Date(Date.now() - 1000);
  await visitor.submit(await visitor.open(FORM), { name: 'Test Household Once' });
  await visitor.submit(await visitor.open(FORM), { name: 'Test Household Twice' });
  const changes = await changesOf(householdId);
  assert.deepEqual(changes.map((c) => [c.person_id, c.item, c.field, c.before, c.after]), [
    [personId, 'household', 'name', null, 'Test Household Once'],
    [personId, 'household', 'name', 'Test Household Once', 'Test Household Twice'],
  ]);
  for (const change of changes) assert.ok(change.changed_at >= started && change.changed_at <= new Date(Date.now() + 1000), 'each row has the time');
});

test('T28: a name typed as markup shows as typed, and no element is made from it (R41)', async () => {
  const { visitor, householdId } = await homeIn('new', 'twenty-eight');
  const typed = '<b>Test</b> <img src=x onerror=alert(1)> & "Household"';
  await visitor.submit(await visitor.open(FORM), { name: typed });
  assert.equal(await nameOf(householdId), typed, 'stored exactly as typed');
  const home = await visitor.open('/');
  const form = await visitor.open(FORM);
  assert.equal(typedIn(form.html), typed, 'the form holds it as typed');
  for (const page of [home, form]) {
    assert.ok(page.html.includes('&lt;b&gt;Test&lt;/b&gt; &lt;img src=x onerror=alert(1)&gt; &amp; '), `${page.path} shows it as plain text`);
    assert.doesNotMatch(page.html, /<b>Test<\/b>|<img src=x/, `${page.path} holds no element made from it`);
  }
});

test('T29: a signed-in person cannot name a household they do not belong to (access rules)', async () => {
  const mine = await starter('twenty-nine.mine');
  const theirs = await starter('twenty-nine.theirs', 'Test Household Theirs');
  const form = await mine.visitor.open(FORM);
  for (const field of ['household', 'householdId', 'household_id', 'id']) {
    await mine.visitor.submit(form, { name: 'Test Household Taken' }, { extra: { [field]: theirs.householdId } });
  }
  assert.equal(await nameOf(theirs.householdId), 'Test Household Theirs', 'nothing is saved to the other household');
  assert.deepEqual(await changesOf(theirs.householdId), [], 'and nothing is recorded for it');
  assert.equal(await nameOf(mine.householdId), 'Test Household Taken', 'the name went to their own household');
});

test('T33: the only names in the page source are the ones the test gave (R46)', async () => {
  const { who, visitor, name } = await homeIn('named', 'thirty-three');
  // The menu a phone shows, then the navigation and the top bar a wide screen shows. Both are in the page source.
  const SHELL = 'Home Start Home Money Savings Set up Goals Set up Support Settings Sign out Fledge Savings and goals Start Home Money Savings Set up Goals Set up Support Settings Sign out';
  const fixed = {
    '/': `${SHELL} Home Set up ? 1. Name your household Done Change 2. Add your first saving Add a saving 3. Set your first goal Set a goal`,
    [FORM]: `${SHELL} Home / Set up / Step 1 of 3 Name your household Household name ${HELP_LINE} Save Cancel`,
  };
  for (const path of ['/', FORM]) {
    const page = await visitor.open(path);
    const body = visibleText(page.html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)[1]);
    assert.ok(body.includes(who.name) && body.includes(name), `${path} shows the two names the test gave`);
    const without = body.split(name).join('').split(who.name).join('').replace(/\s+/g, ' ').trim();
    assert.equal(without, fixed[path], `${path}: every other word is fixed wording`);
    assert.deepEqual([...new Set(page.html.match(/Test (Person|Household) [A-Za-z0-9.-]+/g))].sort(), [name, who.name].sort(), `${path}: no name from anywhere else`);
    assert.ok(!page.html.includes(who.email), `${path}: not the person's address`);
    assert.doesNotMatch(page.html, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, `${path}: no address at all`);
    assert.doesNotMatch(body, /[$€£]/, `${path}: no figure of money`);
  }
});

test('T34: opened through "Change", the button reads "Save", and saving returns to Home (R47)', async () => {
  const { visitor, householdId } = await homeIn('named', 'thirty-four');
  const form = await visitor.open(stepsOf((await visitor.open('/')).html)[0].buttons[0].href);
  assert.deepEqual(buttonsOf(form.html).map((b) => b.text), ['Save', 'Cancel']);
  const after = await visitor.submit(form, { name: 'Test Household Changed' });
  assert.equal(after.sent, 303);
  assert.equal(after.path, '/', 'Home shows');
  assert.match(after.html, /<h1\b[^>]*>Home<\/h1>/);
  assert.equal(await nameOf(householdId), 'Test Household Changed');
  assert.ok(barOf(after.html).startsWith('Test Household Changed'));
});

// The forms behind steps 2 and 3 are built now, and took the place of their short pages.
// See R3 of 02_Specification/information-entry.md. Their tests are in information-entry.test.mjs.
test('T35: a link to Settings opens a short page that leads back to Home, and steps 2 and 3 open no short page (R48)', async () => {
  const { visitor, home } = await homeIn('new', 'thirty-five');
  const steps = stepsOf(home.html);
  assert.deepEqual([steps[1].buttons[0].href, steps[2].buttons[0].href, navOf(home.html).items[3].link], [STEP_2, STEP_3, SETTINGS]);
  for (const path of [STEP_2, STEP_3]) assert.ok(!(await visitor.open(path)).text.includes(NOT_BUILT), `${path} is no longer a short page`);
  for (const path of [SETTINGS]) {
    const page = await visitor.open(path);
    assert.equal(page.status, 200, path);
    assert.equal((page.html.match(/<h1\b/g) ?? []).length, 1, `${path} has one heading`);
    const body = visibleText(page.html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '');
    assert.ok(body.includes(NOT_BUILT), `${path} says it is not built yet`);
    assert.ok(body.split(/\s+/).length <= 16, `${path} is short: ${body}`);
    const back = page.html.match(/<main\b[^>]*>[\s\S]*?<a\b([^>]*)>Back to Home<\/a>/)?.[1] ?? '';
    assert.match(back, /href="\/"/, `${path} leads back to Home`);
    assert.doesNotMatch(page.html, /<(input|textarea|select)\b/i, `${path} asks for nothing`);
  }
  assert.equal((await visitor.open('/')).path, '/');
  assert.equal((await ready().visitor().open(STEP_2)).path, '/sign-in', 'the short pages need a session too');
});
