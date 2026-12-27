// The forms behind setup steps 2 and 3, and the end of setup, as the built app does them.
// Run `npm run build` first, then `npm run test:app`.
// These are acceptance tests from 02_Specification/information-entry.md, part 4. Each name starts with its number there.
// Google is a stand-in, the database is a throwaway one on this computer, and every address is a plain test address.
// The tests that need a real browser are in information-entry-screens.test.mjs. The database rules are in tests/information-entry.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { formWith, startApp, visibleText } from '../helpers/app.mjs';
import { addSaving } from '../helpers/savings-stand-in.mjs';

let app = null;
let failure = null;

before(async () => {
  try { app = await startApp(); } catch (error) { failure = error; }
}, { timeout: 240000 });

after(async () => { if (app) await app.stop(); });

const ready = () => { if (failure) throw failure; return app; };

const STEP_2 = '/set-up/saving';
const STEP_3 = '/set-up/goal';
const NOT_BUILT = 'This page is not built yet.';
const SAVING_HELP = ['What you call it, such as the account or the pot it sits in.', 'The balance as it stands. Type the figure from your own statement.', 'Today, unless you are reading it from an older statement.'];
const GOAL_HELP = ['What you are saving toward.', 'How much the goal needs in all.', 'When you want to reach it.', 'A saving counts toward one goal at most.'];
const TAKEN = 'Already counts toward another goal';
const AMOUNT_MESSAGE = 'Enter an amount. Use numbers only.';
const DATE_MESSAGE = 'Enter the date the amount was true.';
const DATE_RANGE_MESSAGE = 'Use today or an earlier date.';

// A day counted from today, on the clock every copy of the app shares.
const day = (offset) => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10); };

// What the stand-in for Google answers for one person.
const person = (key) => ({ sub: `stand-in-entry-${key}`, email: `entry.${key}@test.example`, email_verified: true, name: `Test Person ${key}` });
const idOf = async (who) => (await ready().rows('select id from people where email = $1', [who.email]))[0].id;

const savingsOf = (id) => ready().rows('select id, name, closed_at from savings where household_id = $1 order by created_at, id', [id]);
const balancesOf = (id) => ready().rows('select id, saving_id, amount::text as amount, true_on::text as true_on, entered_by, entered_at from saving_balances where household_id = $1 order by entered_at, id', [id]);
const goalsOf = (id) => ready().rows('select id, name, target_amount::text as target_amount, target_date::text as target_date from goals where household_id = $1 order by created_at, id', [id]);
const linksOf = (id) => ready().rows('select goal_id, saving_id from goal_savings where household_id = $1', [id]);
const changesOf = (id) => ready().rows('select * from change_log where household_id = $1 order by changed_at, id', [id]);
const endedOf = async (id) => (await ready().rows('select setup_ended_at from households where id = $1', [id]))[0].setup_ended_at;

// The first person of a new household, signed in. `state` says how far setup has come:
// "new" has no name, "named" has one, and "saving" also has a saving, written straight to its table.
async function starter(key, state = 'named') {
  const who = person(key);
  const { householdId } = await ready().invite(who.email);
  const name = state === 'new' ? null : `Test Household ${key}`;
  if (name) await app.rows('update households set name = $2 where id = $1', [householdId, name]);
  const savingId = state === 'saving' ? await addSaving(app, householdId) : null;
  const visitor = app.visitor();
  await visitor.signIn(who);
  return { who, visitor, householdId, name, savingId, personId: await idOf(who) };
}

// A person invited to a household that exists, signed in.
async function joiner(key, householdId) {
  const who = person(key);
  await ready().rows('insert into invitations (email, household_id) values ($1, $2)', [who.email, householdId]);
  const visitor = app.visitor();
  await visitor.signIn(who);
  return { who, visitor, householdId, personId: await idOf(who) };
}

// Fills in step 2 and presses its button, as a browser with page scripts off would.
async function saveSaving(visitor, typed = {}, page = null) {
  return visitor.submit(page ?? await visitor.open(STEP_2), { name: 'Test Saving', amount: '100', date: day(-1), ...typed });
}

// Fills in step 3 and presses "Save and finish".
async function saveGoal(visitor, typed = {}, page = null) {
  return visitor.submit(page ?? await visitor.open(STEP_3), { name: 'Test Goal', target: '500', date: day(30), ...typed }, { extra: { press: 'save' } });
}

// Presses "Skip for now" on step 3, with whatever was typed.
async function skipGoal(visitor, typed = { name: '' }, page = null) {
  return visitor.submit(page ?? await visitor.open(STEP_3), typed, { extra: { press: 'skip' } });
}

// A household whose setup has ended, through the forms: by "Save and finish" or by "Skip for now".
async function ended(key, how) {
  const made = await starter(key);
  await saveSaving(made.visitor);
  const [{ id: savingId }] = await savingsOf(made.householdId);
  const last = how === 'save' ? await saveGoal(made.visitor, { saving: [savingId] }) : await skipGoal(made.visitor);
  return { ...made, savingId, last };
}

const decode = (text) => text.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attribute = (tag, name) => { const found = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return found ? decode(found[1]) : undefined; };

// The form card on a page: each field with its label, its input, and the line of help or the message under it.
function cardOf(html) {
  const card = html.match(/<form class="formCard"[^>]*>([\s\S]*?)<\/form>/)?.[1] ?? '';
  const fields = [...card.matchAll(/<div class="f"[^>]*>([\s\S]*?)(?=<div class="f"|<div class="acts")/g)].map(([, inner]) => {
    const inputs = [...inner.matchAll(/<input\b[^>]*>/g)].map(([tag]) => tag);
    const input = inputs[0] ?? '';
    const message = inner.match(/<p class="e"[^>]*>([\s\S]*?)<\/p>/);
    return {
      label: visibleText(inner.match(/<(label|span) class="l"[^>]*>([\s\S]*?)<\/\1>/)?.[2] ?? ''),
      labelFor: attribute(inner.match(/<label class="l"[^>]*>/)?.[0] ?? '', 'for'),
      input,
      id: attribute(input, 'id'),
      name: attribute(input, 'name'),
      type: attribute(input, 'type'),
      value: attribute(input, 'value') ?? '',
      refused: /aria-invalid="true"/.test(input) && /class="[^"]*\berr\b/.test(input),
      described: attribute(input, 'aria-describedby'),
      sign: /<div class="money"[^>]*><span class="pre"[^>]*>\$<\/span><input\b/.test(inner),
      help: visibleText(inner.match(/<p class="h"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''),
      helpId: attribute(inner.match(/<p class="h"[^>]*>/)?.[0] ?? '', 'id'),
      message: message ? visibleText(message[1]) : '',
      messageIcon: message ? /<svg\b/.test(message[1]) : false,
      messageId: attribute(inner.match(/<p class="e"[^>]*>/)?.[0] ?? '', 'id'),
      picks: [...inner.matchAll(/<label class="pick([^"]*)"[^>]*>([\s\S]*?)<\/label>/g)].map(([, classes, row]) => {
        const box = row.match(/<input\b[^>]*>/)?.[0] ?? '';
        return { name: decode(row.match(/<span class="pickName"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''), value: attribute(box, 'value'), box: attribute(box, 'type') === 'checkbox', ticked: /\schecked\b/.test(box), off: /\sdisabled\b/.test(box) && /\boff\b/.test(classes), why: visibleText(row.match(/<span class="why"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? '') };
      }),
    };
  });
  const buttons = [...(card.match(/<div class="acts"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '').matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, a, text]) => ({ text: visibleText(text), tag, href: attribute(a, 'href'), filled: /class="[^"]*\bpri\b/.test(a) }));
  return { fields, buttons, hidden: [...card.matchAll(/<input\b[^>]*type="hidden"[^>]*>/g)].map(([tag]) => [attribute(tag, 'name'), attribute(tag, 'value')]) };
}

const messagesOf = (html) => Object.fromEntries(cardOf(html).fields.filter((f) => f.message).map((f) => [f.name ?? f.label, f.message]));
const typedOf = (html) => Object.fromEntries(cardOf(html).fields.filter((f) => f.name && f.type !== 'checkbox').map((f) => [f.name, f.value]));

// The three steps as Home lists them.
function stepsOf(html) {
  const list = html.match(/<ol class="steps"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '';
  return [...list.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)].map(([, attributes, inner]) => ({
    current: /aria-current="step"/.test(attributes),
    done: visibleText(inner.match(/<span class="good"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? '') === 'Done',
    buttons: [...inner.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, a, text]) => ({ text: visibleText(text), href: attribute(a, 'href') })),
  }));
}
const currentStep = (html) => stepsOf(html).findIndex((step) => step.current) + 1;

// The navigation beside the page: each item with its label and whether it is a link.
function navOf(html) {
  const side = html.match(/<aside class="side"[^>]*>([\s\S]*?)<\/aside>/)?.[1] ?? '';
  return [...side.matchAll(/<(a|span) class="nav\b[^"]*"([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, attributes, inner]) => ({
    name: visibleText(inner.replace(/<span class="pill"[\s\S]*$/, '')),
    label: visibleText(inner.match(/<span class="pill"[^>]*>([\s\S]*)$/)?.[1] ?? ''),
    link: tag === 'a' ? attribute(attributes, 'href') : null,
  }));
}

// Sends a form as `submit` does, and returns the app's reply itself, so its address and its cookies can be read.
async function rawSubmit(visitor, page, typed, extra = {}) {
  const form = formWith(page.html, Object.keys(typed)[0]);
  const body = new FormData();
  for (const [name, value] of form.fields) body.append(name, name in typed ? typed[name] : value);
  for (const [name, value] of Object.entries(extra)) body.append(name, value);
  return visitor.request(form.action || page.path, { method: 'POST', headers: { origin: visitor.origin }, body });
}

test('T1: a visitor with no session is sent to the sign-in screen from both forms (R1)', async () => {
  const visitor = ready().visitor();
  for (const path of [STEP_2, STEP_3]) {
    assert.equal((await visitor.open(path)).path, '/sign-in', path);
    const sent = await visitor.post(path, { name: 'Test Saving Nobody', amount: '1', date: day(-1), target: '1' });
    assert.ok(sent.status === 403 || sent.headers.get('location')?.endsWith('/sign-in'), `${path}: a save with no session saves nothing`);
  }
  assert.deepEqual(await app.rows("select 1 from savings where name = 'Test Saving Nobody'"), []);
  assert.deepEqual(await app.rows("select 1 from goals where name = 'Test Saving Nobody'"), []);
});

test('T2: "Add a saving" on Home opens the step 2 form, with its trail, heading, three labels and three help lines (R2, R3, R6 to R10)', async () => {
  const { visitor } = await starter('two');
  const home = await visitor.open('/');
  assert.deepEqual(stepsOf(home.html)[1].buttons, [{ text: 'Add a saving', href: STEP_2 }]);
  const form = await visitor.open(STEP_2);
  assert.equal(form.status, 200);
  assert.equal(form.path, STEP_2, 'the form has its own address');
  assert.ok(!form.text.includes(NOT_BUILT), 'the form took the place of the short page (R3)');
  assert.match(form.html, /<p class="crumb"[^>]*>Home \/ Set up \/ Step 2 of 3<\/p>/, 'the trail');
  assert.match(form.html, /<h1\b[^>]*>Add your first saving<\/h1>/, 'the heading');
  assert.equal((form.html.match(/<h1\b/g) ?? []).length, 1);
  const { fields, buttons } = cardOf(form.html);
  assert.deepEqual(fields.map((f) => f.label), ['Name of the saving', 'Amount', 'Date the amount was true']);
  assert.deepEqual(fields.map((f) => f.name), ['name', 'amount', 'date']);
  assert.deepEqual(fields.map((f) => f.help), SAVING_HELP);
  for (const field of fields) {
    assert.ok(field.id && field.labelFor === field.id, `"${field.label}" is a label that stays visible, tied to its field`);
    assert.doesNotMatch(field.input, /placeholder=/, 'the label is not a hint inside the field');
    assert.equal(field.described, field.helpId, 'the help line is tied to the field');
    assert.equal(field.message, '', 'no message before anything is sent');
  }
  assert.deepEqual(buttons, [{ text: 'Save and continue', tag: 'button', href: undefined, filled: true }, { text: 'Cancel', tag: 'a', href: '/', filled: false }]);
});

test('T3: the three fields are empty, a "$" sits in front of the amount, and the date field is a date picker (R11, R12, R13)', async () => {
  const { visitor } = await starter('three');
  const form = await visitor.open(STEP_2);
  const [name, amount, date] = cardOf(form.html).fields;
  assert.deepEqual([name.value, amount.value, date.value], ['', '', ''], 'no value is filled in for the person');
  assert.ok(amount.sign, 'the sign is fixed in front of the amount field');
  assert.deepEqual([name.sign, date.sign], [false, false], 'and in front of no other field');
  assert.equal(amount.type, 'text', 'the amount is typed as text, so a comma is not refused by the browser');
  assert.equal(date.type, 'date', 'the browser\'s own date picker');
  assert.equal(name.type, 'text');
});

test('T4: with no household name, the address of step 2 and of step 3 opens Home, with step 1 current (R4)', async () => {
  const { visitor, householdId } = await starter('four', 'new');
  for (const path of [STEP_2, STEP_3]) {
    const opened = await visitor.open(path);
    assert.equal(opened.path, '/', `${path} opens Home`);
    assert.equal(currentStep(opened.html), 1);
  }
  // A save sent to either address is not taken either.
  const named = await starter('four.named');
  const step2 = await named.visitor.open(STEP_2);
  assert.equal((await visitor.submit({ ...step2, path: STEP_2 }, { name: 'Test Saving', amount: '100', date: day(-1) })).path, '/');
  assert.deepEqual(await savingsOf(householdId), []);
});

test('T5: with a name and no saving, the address of step 3 opens Home, with step 2 current (R4)', async () => {
  const { visitor, householdId } = await starter('five');
  const opened = await visitor.open(STEP_3);
  assert.equal(opened.path, '/');
  assert.equal(currentStep(opened.html), 2);
  // A goal sent from a page another household was given is not taken, and setup does not end.
  const other = await starter('five.other', 'saving');
  const step3 = await other.visitor.open(STEP_3);
  for (const press of ['save', 'skip']) {
    const sent = await visitor.submit(step3, { name: 'Test Goal', target: '500', date: day(30) }, { extra: { press } });
    assert.equal(sent.path, '/', press);
  }
  assert.deepEqual(await goalsOf(householdId), []);
  assert.equal(await endedOf(householdId), null);
});

test('T6: "Save and continue" saves the saving and its first balance in one step, and opens step 3 (R14)', async () => {
  const { visitor, householdId, personId } = await starter('six');
  const after = await saveSaving(visitor, { name: 'Test Saving', amount: '1250.5', date: day(-3) });
  assert.equal(after.sent, 303);
  assert.equal(after.path, STEP_3, 'step 3 opens');
  assert.match(after.html, /<h1\b[^>]*>Set your first goal<\/h1>/);
  const savings = await savingsOf(householdId);
  assert.deepEqual(savings.map((s) => [s.name, s.closed_at]), [['Test Saving', null]], 'one saving');
  assert.deepEqual((await balancesOf(householdId)).map((b) => [b.saving_id, b.amount, b.true_on, b.entered_by]), [[savings[0].id, '1250.50', day(-3), personId]], 'with one balance');
  const home = await visitor.open('/');
  assert.deepEqual(stepsOf(home.html).map((s) => s.done), [true, true, false]);
  assert.equal(currentStep(home.html), 3);
});

test('T7: "Cancel" on step 2 returns to Home and saves nothing (R15)', async () => {
  const { visitor, householdId } = await starter('seven');
  const form = await visitor.open(STEP_2);
  const cancel = cardOf(form.html).buttons.find((b) => b.text === 'Cancel');
  assert.equal(cancel.tag, 'a', 'Cancel is a link, so what was typed is never sent');
  const home = await visitor.open(cancel.href);
  assert.equal(home.path, '/');
  assert.equal(currentStep(home.html), 2, 'step 2 is still the current step');
  assert.deepEqual(await savingsOf(householdId), []);
  assert.deepEqual(await changesOf(householdId), []);
});

test('T8: a name left empty, and one of 61 characters, are each refused with their own message (R16, R17)', async () => {
  const { visitor, householdId } = await starter('eight');
  const tooLong = 'Test Saving '.padEnd(61, 'x');
  for (const [typed, message] of [['', 'Enter a name for the saving.'], ['    ', 'Enter a name for the saving.'], [tooLong, 'Use 60 characters or fewer.']]) {
    const after = await saveSaving(visitor, { name: typed });
    assert.equal(after.path, STEP_2, 'the person stays on the form');
    assert.deepEqual(messagesOf(after.html), { name: message });
    assert.equal(typedOf(after.html).name, typed, 'what was typed is still there');
  }
  assert.deepEqual(await savingsOf(householdId), [], 'no saving exists');
  assert.equal((await saveSaving(visitor, { name: tooLong.slice(0, 60) })).path, STEP_3, 'a name of 60 characters is saved');
  assert.deepEqual((await savingsOf(householdId)).map((s) => s.name), [tooLong.slice(0, 60)]);
});

test('T9: the spaces around a name are removed, and the spaces inside it are kept (R16)', async () => {
  const { visitor, householdId } = await starter('nine');
  assert.equal((await saveSaving(visitor, { name: '   Test  Saving  Nine   ' })).path, STEP_3);
  assert.deepEqual((await savingsOf(householdId)).map((s) => s.name), ['Test  Saving  Nine']);
  assert.equal((await changesOf(householdId))[0].after, 'Test  Saving  Nine');
});

test('T10: amounts typed as 1250, 1250.5, 1,250.50 and 0 are each stored exactly (R18, R20, R59)', async () => {
  for (const [typed, stored] of [['1250', '1250.00'], ['1250.5', '1250.50'], ['1,250.50', '1250.50'], ['0', '0.00']]) {
    const { visitor, householdId } = await starter(`ten.${typed.replace(/\D/g, '-')}`);
    assert.equal((await saveSaving(visitor, { amount: typed })).path, STEP_3, typed);
    assert.deepEqual((await balancesOf(householdId)).map((b) => b.amount), [stored], typed);
    // R59: what is shown again is what was typed, to the cent.
    assert.equal(typedOf((await visitor.open(STEP_2)).html).amount, stored, typed);
  }
});

test('T11: an amount left empty, typed as letters, as -5 and as 1.999 is refused each time (R19, R20)', async () => {
  const { visitor, householdId } = await starter('eleven');
  for (const typed of ['', 'abc', '-5', '1.999']) {
    const after = await saveSaving(visitor, { amount: typed });
    assert.equal(after.path, STEP_2, JSON.stringify(typed));
    assert.deepEqual(messagesOf(after.html), { amount: AMOUNT_MESSAGE }, JSON.stringify(typed));
    assert.equal(typedOf(after.html).amount, typed, 'what was typed is still there');
  }
  assert.deepEqual(await savingsOf(householdId), []);
});

test('T12: an amount of 1 billion is refused with the message about 1 billion (R20)', async () => {
  const { visitor, householdId } = await starter('twelve');
  for (const typed of ['1000000000', '1,000,000,000.00']) {
    const after = await saveSaving(visitor, { amount: typed });
    assert.deepEqual(messagesOf(after.html), { amount: 'Enter an amount under 1 billion.' }, typed);
  }
  assert.deepEqual(await savingsOf(householdId), []);
  assert.equal((await saveSaving(visitor, { amount: '999,999,999.99' })).path, STEP_3, 'one cent under 1 billion is saved');
  assert.deepEqual((await balancesOf(householdId)).map((b) => b.amount), ['999999999.99']);
});

test('T13: no date, and a date that does not exist, are each refused (R21)', async () => {
  const { visitor, householdId } = await starter('thirteen');
  for (const typed of ['', '2026-02-30', 'yesterday']) {
    const after = await saveSaving(visitor, { date: typed });
    assert.equal(after.path, STEP_2, JSON.stringify(typed));
    assert.deepEqual(messagesOf(after.html), { date: DATE_MESSAGE }, JSON.stringify(typed));
  }
  assert.deepEqual(await savingsOf(householdId), []);
});

test('T14: a date two days ahead, and one in 1899, are each refused (R22)', async () => {
  const { visitor, householdId } = await starter('fourteen');
  for (const typed of [day(2), '1899-12-31']) {
    const after = await saveSaving(visitor, { date: typed });
    assert.equal(after.path, STEP_2, typed);
    assert.deepEqual(messagesOf(after.html), { date: DATE_RANGE_MESSAGE }, typed);
    assert.equal(typedOf(after.html).date, typed, 'what was typed is still there');
  }
  assert.deepEqual(await savingsOf(householdId), []);
});

test('T15: today\'s date and tomorrow\'s are both saved (R23)', async () => {
  for (const offset of [0, 1]) {
    const { visitor, householdId } = await starter(`fifteen.${offset}`);
    assert.equal((await saveSaving(visitor, { date: day(offset) })).path, STEP_3, day(offset));
    assert.deepEqual((await balancesOf(householdId)).map((b) => b.true_on), [day(offset)]);
  }
});

test('T16: with all three fields wrong, three messages show, each beside its field, and what was typed is still there (R50)', async () => {
  const { visitor, householdId } = await starter('sixteen');
  const typed = { name: 'Test Saving '.padEnd(61, 'x'), amount: 'twelve', date: day(2) };
  const after = await saveSaving(visitor, typed);
  assert.equal(after.path, STEP_2, 'the person stays on the form');
  assert.match(after.html, /<h1\b[^>]*>Add your first saving<\/h1>/);
  const { fields } = cardOf(after.html);
  assert.deepEqual(fields.map((f) => [f.name, f.message]), [['name', 'Use 60 characters or fewer.'], ['amount', AMOUNT_MESSAGE], ['date', DATE_RANGE_MESSAGE]], 'each message is in the block of its own field');
  assert.deepEqual(typedOf(after.html), typed);
  assert.deepEqual(await savingsOf(householdId), []);
  // One wrong field shows one message, and the other two keep their help lines.
  const one = await saveSaving(visitor, { amount: '' }, after);
  assert.deepEqual(cardOf(one.html).fields.map((f) => [f.message, f.help]), [['', SAVING_HELP[0]], [AMOUNT_MESSAGE, ''], ['', SAVING_HELP[2]]]);
});

test('T17: a refused field has a message in words with an icon, is marked, and shows no help line (R51)', async () => {
  const { visitor } = await starter('seventeen');
  const after = await saveSaving(visitor, { amount: '' });
  const [name, amount] = cardOf(after.html).fields;
  assert.equal(amount.message, AMOUNT_MESSAGE, 'in words');
  assert.ok(amount.messageIcon, 'with an icon');
  assert.ok(amount.refused, 'the field is marked for assistive technology, and has the thicker edge');
  assert.equal(amount.help, '', 'the message takes the help line\'s place');
  assert.ok(amount.messageId && amount.described === amount.messageId, 'the message is tied to the field');
  assert.deepEqual([name.refused, name.message, name.help], [false, '', SAVING_HELP[0]], 'a field with no problem is as it was');
});

test('T20: a request to save a saving or a goal that comes from another site is refused (R53)', async () => {
  const first = await starter('twenty');
  const step2 = await first.visitor.open(STEP_2);
  const second = await starter('twenty.goal', 'saving');
  const step3 = await second.visitor.open(STEP_3);
  for (const origin of ['https://elsewhere.example', app.origin.replace('127.0.0.1', 'localhost'), 'null', null]) {
    assert.equal((await first.visitor.submit(step2, { name: 'Test Saving Elsewhere', amount: '100', date: day(-1) }, { origin })).sent, 403, `step 2, refused from ${origin}`);
    for (const press of ['save', 'skip']) {
      assert.equal((await second.visitor.submit(step3, { name: 'Test Goal Elsewhere', target: '500', date: day(30) }, { origin, extra: { press } })).sent, 403, `step 3 ${press}, refused from ${origin}`);
    }
  }
  assert.deepEqual(await savingsOf(first.householdId), [], 'no saving exists');
  assert.deepEqual(await changesOf(first.householdId), []);
  assert.deepEqual(await goalsOf(second.householdId), [], 'no goal exists');
  assert.equal(await endedOf(second.householdId), null, 'and setup has not ended');
  assert.equal((await saveSaving(first.visitor, {}, step2)).path, STEP_3, 'the same request from the app itself is accepted');
});

test('T21: after a refused save of each form, neither the address nor the cookies hold what was typed (R54)', async () => {
  const first = await starter('twenty-one');
  const second = await starter('twenty-one.goal', 'saving');
  const typedSaving = { name: 'Test Saving Kept Private', amount: 'not-a-figure-4411', date: '2026-02-30' };
  const typedGoal = { name: 'Test Goal Kept Private', target: 'not-a-figure-5522', date: '2026-02-31' };
  for (const [made, path, typed] of [[first, STEP_2, typedSaving], [second, STEP_3, typedGoal]]) {
    const reply = await rawSubmit(made.visitor, await made.visitor.open(path), typed, path === STEP_3 ? { press: 'save' } : {});
    assert.equal(reply.status, 200, `${path}: the form is shown again, at its own address`);
    assert.equal(reply.headers.get('location'), null, `${path}: the browser is sent nowhere`);
    const html = await reply.text();
    assert.ok(Object.keys(messagesOf(html)).length >= 2, `${path}: the save was refused`);
    const kept = [reply.url, ...reply.headers.getSetCookie(), made.visitor.cookieHeader()].join(' ');
    for (const value of Object.values(typed)) {
      assert.ok(!kept.includes(value) && !kept.includes(encodeURIComponent(value)), `${path}: "${value}" is in no address and no cookie`);
    }
    assert.equal(new URL(reply.url).search, '', `${path}: the address carries nothing`);
    for (const link of html.match(/\bhref="[^"]*"/g) ?? []) assert.ok(!Object.values(typed).some((value) => decode(link).includes(value)), `${path}: no link holds what was typed`);
  }
});

test('T22: for a household that already has a saving, a save as new adds nothing and opens Home (R24)', async () => {
  const { visitor, householdId } = await starter('twenty-two');
  const asNew = await visitor.open(STEP_2);
  assert.deepEqual(cardOf(asNew.html).hidden.find(([name]) => name === 'opened'), ['opened', 'new']);
  // Another member saves the first saving while this form is still open.
  const other = await joiner('twenty-two.other', householdId);
  await saveSaving(other.visitor, { name: 'Test Saving First' });
  const records = (await changesOf(householdId)).length;
  const after = await saveSaving(visitor, { name: 'Test Saving Second', amount: '5' }, asNew);
  assert.equal(after.path, '/', 'Home opens');
  assert.deepEqual((await savingsOf(householdId)).map((s) => s.name), ['Test Saving First'], 'no second saving exists, and the first is as it was');
  assert.equal((await balancesOf(householdId)).length, 1);
  assert.equal((await changesOf(householdId)).length, records, 'and nothing was recorded');
  // The same save with its fields wrong adds nothing either.
  assert.equal((await saveSaving(visitor, { name: '', amount: '', date: '' }, asNew)).path, '/');
});

test('T23: "Change" on step 2 opens the form holding the saved name, amount and date, and its button reads "Save" (R25, R27)', async () => {
  const { visitor } = await starter('twenty-three');
  await saveSaving(visitor, { name: 'Test Saving Kept', amount: '1,250.5', date: day(-7) });
  const home = await visitor.open('/');
  const change = stepsOf(home.html)[1].buttons[0];
  assert.deepEqual([change.text, change.href], ['Change', STEP_2]);
  const form = await visitor.open(change.href);
  assert.equal(form.path, STEP_2);
  assert.deepEqual(typedOf(form.html), { name: 'Test Saving Kept', amount: '1250.50', date: day(-7) });
  assert.deepEqual(cardOf(form.html).buttons.map((b) => [b.text, b.filled]), [['Save', true], ['Cancel', false]]);
  assert.match(form.html, /<h1\b[^>]*>Add your first saving<\/h1>/);
});

test('T24: the form shows the amount with the later date, then the one entered last on the same date (R26)', async () => {
  const { visitor, householdId, savingId } = await starter('twenty-four', 'saving');
  const add = 'insert into saving_balances (saving_id, household_id, amount, true_on, entered_at) values ($1, $2, $3, $4, $5)';
  await app.rows(add, [savingId, householdId, '300', day(-10), new Date(Date.now() + 60000)]);
  await app.rows(add, [savingId, householdId, '200', day(0), new Date(Date.now() - 60000)]);
  let shown = typedOf((await visitor.open(STEP_2)).html);
  assert.deepEqual([shown.amount, shown.date], ['200.00', day(0)], 'the later date, though another balance was entered after it');
  await app.rows(add, [savingId, householdId, '450', day(1), new Date(Date.now() + 180000)]);
  await app.rows(add, [savingId, householdId, '400', day(1), new Date(Date.now() + 120000)]);
  shown = typedOf((await visitor.open(STEP_2)).html);
  assert.deepEqual([shown.amount, shown.date], ['450.00', day(1)], 'of two on one date, the one entered last');
});

test('T25: with only the name changed, the saving is renamed, keeps its one balance, and Home shows (R27, R28, R30)', async () => {
  const { visitor, householdId } = await starter('twenty-five');
  await saveSaving(visitor, { name: 'Test Saving Before', amount: '100', date: day(-2) });
  const before = await balancesOf(householdId);
  const form = await visitor.open(STEP_2);
  const after = await visitor.submit(form, { name: 'Test Saving After' });
  assert.equal(after.sent, 303);
  assert.equal(after.path, '/', 'Home shows');
  assert.match(after.html, /<h1\b[^>]*>Home<\/h1>/);
  assert.deepEqual((await savingsOf(householdId)).map((s) => s.name), ['Test Saving After']);
  assert.deepEqual(await balancesOf(householdId), before, 'still one balance, unaltered');
});

test('T26: with the amount changed, the saving has two balances, and the first is unaltered (R29)', async () => {
  const { visitor, householdId, personId } = await starter('twenty-six');
  await saveSaving(visitor, { amount: '100', date: day(-2) });
  const [first] = await balancesOf(householdId);
  assert.equal((await visitor.submit(await visitor.open(STEP_2), { amount: '150.25' })).path, '/');
  let balances = await balancesOf(householdId);
  assert.deepEqual(balances.map((b) => [b.amount, b.true_on, b.entered_by]), [['100.00', day(-2), personId], ['150.25', day(-2), personId]]);
  assert.deepEqual(balances[0], first, 'the first balance is unaltered');
  // A changed date adds a balance too.
  assert.equal((await visitor.submit(await visitor.open(STEP_2), { date: day(-1) })).path, '/');
  balances = await balancesOf(householdId);
  assert.deepEqual(balances.map((b) => [b.amount, b.true_on]), [['100.00', day(-2)], ['150.25', day(-2)], ['150.25', day(-1)]]);
  assert.deepEqual(balances[0], first);
  assert.equal((await savingsOf(householdId)).length, 1, 'and no second saving');
  // A refused change saves nothing.
  const refused = await visitor.submit(await visitor.open(STEP_2), { name: '', amount: '-1' });
  assert.deepEqual(messagesOf(refused.html), { name: 'Enter a name for the saving.', amount: AMOUNT_MESSAGE });
  assert.deepEqual(cardOf(refused.html).buttons.map((b) => b.text), ['Save', 'Cancel'], 'the form is still the one opened through "Change"');
  assert.equal((await balancesOf(householdId)).length, 3);
});

test('T27: "Set a goal" on Home opens the step 3 form, with its trail, heading, four fields, help lines and three buttons in order (R31 to R34, R37)', async () => {
  const { visitor } = await starter('twenty-seven');
  await saveSaving(visitor);
  const home = await visitor.open('/');
  assert.deepEqual(stepsOf(home.html)[2].buttons, [{ text: 'Set a goal', href: STEP_3 }]);
  const form = await visitor.open(STEP_3);
  assert.equal(form.status, 200);
  assert.equal(form.path, STEP_3, 'the form has its own address');
  assert.ok(!form.text.includes(NOT_BUILT), 'the form took the place of the short page (R3)');
  assert.match(form.html, /<p class="crumb"[^>]*>Home \/ Set up \/ Step 3 of 3<\/p>/, 'the trail');
  assert.match(form.html, /<h1\b[^>]*>Set your first goal<\/h1>/, 'the heading');
  const { fields, buttons } = cardOf(form.html);
  assert.deepEqual(fields.map((f) => f.label), ['Name of the goal', 'Target amount', 'Target date', 'Savings that count toward this goal']);
  assert.deepEqual(fields.map((f) => f.help), GOAL_HELP);
  assert.deepEqual(fields.slice(0, 3).map((f) => [f.name, f.type, f.value, f.sign]), [['name', 'text', '', false], ['target', 'text', '', true], ['date', 'date', '', false]]);
  for (const field of fields.slice(0, 3)) assert.ok(field.id && field.labelFor === field.id, `"${field.label}" is tied to its field`);
  assert.deepEqual(buttons, [
    { text: 'Save and finish', tag: 'button', href: undefined, filled: true },
    { text: 'Skip for now', tag: 'button', href: undefined, filled: false },
    { text: 'Cancel', tag: 'a', href: '/', filled: false },
  ]);
});

test('T28: the list of savings names the household\'s saving, and no box is ticked (R34, R35)', async () => {
  const { visitor, householdId } = await starter('twenty-eight');
  await saveSaving(visitor, { name: 'Test Saving Listed' });
  const [{ id }] = await savingsOf(householdId);
  const picks = cardOf((await visitor.open(STEP_3)).html).fields[3].picks;
  assert.deepEqual(picks, [{ name: 'Test Saving Listed', value: id, box: true, ticked: false, off: false, why: '' }]);
});

test('T29: a goal saved with the saving ticked exists, the saving counts toward it, setup has ended, and Home opens (R38, R45)', async () => {
  const started = new Date(Date.now() - 1000);
  const { visitor, householdId } = await starter('twenty-nine');
  await saveSaving(visitor);
  const [{ id: savingId }] = await savingsOf(householdId);
  assert.equal(await endedOf(householdId), null, 'setup has not ended before the goal');
  const after = await saveGoal(visitor, { name: 'Test Goal', target: '5,000.5', date: day(365), saving: [savingId] });
  assert.equal(after.sent, 303);
  assert.equal(after.path, '/', 'Home opens');
  assert.match(after.html, /<h1\b[^>]*>Home<\/h1>/);
  const goals = await goalsOf(householdId);
  assert.deepEqual(goals.map((g) => [g.name, g.target_amount, g.target_date]), [['Test Goal', '5000.50', day(365)]]);
  assert.deepEqual(await linksOf(householdId), [{ goal_id: goals[0].id, saving_id: savingId }]);
  const ended = await endedOf(householdId);
  assert.ok(ended >= started && ended <= new Date(Date.now() + 1000), 'the household holds the date setup ended');
});

test('T30: a goal saved with no saving ticked exists with no saving, and setup has ended (R35, R38)', async () => {
  const { visitor, householdId } = await starter('thirty');
  await saveSaving(visitor);
  assert.equal((await saveGoal(visitor)).path, '/');
  assert.equal((await goalsOf(householdId)).length, 1);
  assert.deepEqual(await linksOf(householdId), []);
  assert.notEqual(await endedOf(householdId), null);
});

test('T31: "Skip for now", with a name typed, saves no goal, ends setup and opens Home (R39, R45)', async () => {
  const { visitor, householdId } = await starter('thirty-one');
  await saveSaving(visitor);
  // What was typed is not checked: every field here would be refused by "Save and finish".
  const after = await skipGoal(visitor, { name: 'Test Goal '.padEnd(61, 'x'), target: 'abc', date: '2026-02-30' });
  assert.equal(after.sent, 303);
  assert.equal(after.path, '/', 'Home opens');
  assert.deepEqual(await goalsOf(householdId), [], 'no goal exists');
  assert.notEqual(await endedOf(householdId), null, 'setup has ended');
  assert.ok(!after.html.includes('Test Goal'), 'what was typed is not kept');
});

test('T32: "Cancel" on step 3 saves no goal, does not end setup, and Home shows step 3 as current (R40)', async () => {
  const { visitor, householdId } = await starter('thirty-two');
  await saveSaving(visitor);
  const form = await visitor.open(STEP_3);
  const cancel = cardOf(form.html).buttons.find((b) => b.text === 'Cancel');
  assert.equal(cancel.tag, 'a', 'Cancel is a link, so what was typed is never sent');
  const home = await visitor.open(cancel.href);
  assert.equal(home.path, '/');
  assert.equal(currentStep(home.html), 3);
  assert.deepEqual(await goalsOf(householdId), []);
  assert.equal(await endedOf(householdId), null);
  assert.equal((await visitor.open(STEP_3)).path, STEP_3, 'step 3 can still be opened');
});

test('T33: a goal with the name empty, the target empty, a target of zero, and no date is refused, each with its own message (R41, R42, R43, R44)', async () => {
  const { visitor, householdId } = await starter('thirty-three');
  await saveSaving(visitor);
  const cases = [
    [{ name: '' }, { name: 'Enter a name for the goal.' }],
    [{ name: 'Test Goal '.padEnd(61, 'x') }, { name: 'Use 60 characters or fewer.' }],
    [{ target: '' }, { target: 'Enter a target amount. Use numbers only.' }],
    [{ target: 'abc' }, { target: 'Enter a target amount. Use numbers only.' }],
    [{ target: '-5' }, { target: 'Enter a target amount. Use numbers only.' }],
    [{ target: '1.999' }, { target: 'Enter a target amount. Use numbers only.' }],
    [{ target: '0' }, { target: 'Enter a target above zero.' }],
    [{ target: '0.00' }, { target: 'Enter a target above zero.' }],
    [{ target: '1,000,000,000' }, { target: 'Enter an amount under 1 billion.' }],
    [{ date: '' }, { date: 'Enter a target date.' }],
    [{ name: '', target: '', date: '' }, { name: 'Enter a name for the goal.', target: 'Enter a target amount. Use numbers only.', date: 'Enter a target date.' }],
  ];
  const [{ id: savingId }] = await savingsOf(householdId);
  for (const [typed, messages] of cases) {
    const after = await saveGoal(visitor, { ...typed, saving: [savingId] });
    assert.equal(after.path, STEP_3, JSON.stringify(typed));
    assert.deepEqual(messagesOf(after.html), messages, JSON.stringify(typed));
    for (const [name, value] of Object.entries(typed)) assert.equal(typedOf(after.html)[name], value, 'what was typed is still there (R50)');
    assert.equal(cardOf(after.html).fields[3].picks[0].ticked, true, 'and so is the ticked box');
    for (const field of cardOf(after.html).fields.filter((f) => f.message)) assert.ok(field.refused && field.messageIcon && field.help === '', 'each message has an icon, and its field is marked (R51)');
  }
  assert.deepEqual(await goalsOf(householdId), []);
  assert.equal(await endedOf(householdId), null, 'setup has not ended');
});

test('T34: a target date of today is refused with "Use a date after today." (R44)', async () => {
  const { visitor, householdId } = await starter('thirty-four');
  await saveSaving(visitor);
  for (const typed of [day(0), day(-1), '1999-01-01']) {
    const after = await saveGoal(visitor, { date: typed });
    assert.deepEqual(messagesOf(after.html), { date: 'Use a date after today.' }, typed);
    assert.equal(typedOf(after.html).date, typed);
  }
  assert.deepEqual(await goalsOf(householdId), []);
  assert.equal((await saveGoal(visitor, { date: day(1) })).path, '/', 'tomorrow is after today');
  assert.deepEqual((await goalsOf(householdId)).map((g) => g.target_date), [day(1)]);
});

test('T35: a saving that counts toward another goal cannot be ticked, and shows why (R36)', async () => {
  // The step 3 form is the only goal form this specification builds, and it closes when setup ends.
  // So the test writes the first goal and its link itself, and leaves setup open.
  const { visitor, householdId, savingId } = await starter('thirty-five', 'saving');
  const freeId = await addSaving(app, householdId, { name: 'Test Saving Free' });
  const [{ id: goalId }] = await app.rows("insert into goals (household_id, name, target_amount, target_date) values ($1, 'Test Goal One', 500, $2) returning id", [householdId, day(30)]);
  await app.rows('insert into goal_savings (goal_id, saving_id, household_id) values ($1, $2, $3)', [goalId, savingId, householdId]);
  const form = await visitor.open(STEP_3);
  const picks = cardOf(form.html).fields[3].picks;
  assert.deepEqual(picks, [
    { name: 'Test Saving', value: savingId, box: true, ticked: false, off: true, why: TAKEN },
    { name: 'Test Saving Free', value: freeId, box: true, ticked: false, off: false, why: '' },
  ]);
  // A request that ticks it all the same saves nothing. The form shows again, with the saving still marked.
  const after = await visitor.submit(form, { name: 'Test Goal Two', target: '200', date: day(60) }, { extra: { press: 'save', saving: savingId } });
  assert.equal(after.path, STEP_3);
  assert.deepEqual((await goalsOf(householdId)).map((g) => g.name), ['Test Goal One'], 'the second goal was not stored');
  assert.deepEqual(await linksOf(householdId), [{ goal_id: goalId, saving_id: savingId }]);
  assert.equal(await endedOf(householdId), null);
  assert.equal(cardOf(after.html).fields[3].picks[0].why, TAKEN);
  assert.equal(typedOf(after.html).name, 'Test Goal Two', 'what was typed is still there');
});

test('T36: once setup has ended, by a save and by a skip, the address of each form opens Home (R5, R67)', async () => {
  for (const how of ['save', 'skip']) {
    const made = await starter(`thirty-six.${how}`);
    await saveSaving(made.visitor);
    // Pages opened before setup ended, and sent after it.
    const staleSaving = await made.visitor.open(STEP_2);
    const staleGoal = await made.visitor.open(STEP_3);
    if (how === 'save') await saveGoal(made.visitor); else await skipGoal(made.visitor);
    const before = { savings: await savingsOf(made.householdId), balances: await balancesOf(made.householdId), goals: await goalsOf(made.householdId), ended: await endedOf(made.householdId), changes: (await changesOf(made.householdId)).length };
    for (const path of [STEP_2, STEP_3]) {
      const opened = await made.visitor.open(path);
      assert.equal(opened.path, '/', `${how}: ${path} opens Home`);
      assert.match(opened.html, /<h1\b[^>]*>Home<\/h1>/);
      assert.ok(!opened.text.includes(NOT_BUILT), `${how}: no page stands in`);
    }
    assert.equal((await made.visitor.submit(staleSaving, { name: 'Test Saving Late', amount: '9' })).path, '/', `${how}: a late save of step 2 opens Home`);
    assert.equal((await saveGoal(made.visitor, { name: 'Test Goal Late' }, staleGoal)).path, '/', `${how}: a late save of step 3 opens Home`);
    assert.equal((await skipGoal(made.visitor, { name: '' }, staleGoal)).path, '/', `${how}: a late skip opens Home`);
    assert.deepEqual({ savings: await savingsOf(made.householdId), balances: await balancesOf(made.householdId), goals: await goalsOf(made.householdId), ended: await endedOf(made.householdId), changes: (await changesOf(made.householdId)).length }, before, `${how}: and nothing changed`);
  }
});

// Stage 2 builds Home once set up, and removes this mark. See R2 and R3 of 02_Specification/home-set-up.md.
test('T36: once setup has ended, Home shows no setup steps, and no page stands in for Home once set up (R47, R48)', { todo: 'Home once set up is built with its own specification, home-set-up.md' }, async () => {
  for (const how of ['save', 'skip']) {
    const made = await ended(`thirty-six.home.${how}`, how);
    const home = await made.visitor.open('/');
    assert.deepEqual(stepsOf(home.html), [], `${how}: Home shows no setup steps`);
    assert.doesNotMatch(home.html, /<h2\b[^>]*>Set up<\/h2>/);
    assert.ok(!home.text.includes(NOT_BUILT));
  }
});

test('T37: once setup has ended, Savings and Goals in the navigation are links with no label (R49)', async () => {
  for (const how of ['save', 'skip']) {
    const made = await ended(`thirty-seven.${how}`, how);
    const nav = navOf(made.last.html);
    assert.deepEqual(nav, [
      { name: 'Home', label: '', link: '/' },
      { name: 'Savings', label: '', link: '/savings' },
      { name: 'Goals', label: '', link: '/goals' },
      { name: 'Settings', label: '', link: '/settings' },
    ], how);
    // Each link leads somewhere. Until its own page is built, it opens the short page that leads back to Home.
    for (const path of ['/savings', '/goals']) {
      const page = await made.visitor.open(path);
      assert.equal(page.status, 200, path);
      assert.ok(page.text.includes(NOT_BUILT));
      assert.match(page.html, /<main\b[^>]*>[\s\S]*?<a\b[^>]*href="\/"[^>]*>Back to Home<\/a>/);
    }
  }
  // Before setup has ended, Goals is still not a link.
  const open = await starter('thirty-seven.open', 'saving');
  assert.deepEqual(navOf((await open.visitor.open('/')).html)[2], { name: 'Goals', label: 'Set up', link: null });
});

test('T38: when the goal is removed after setup ended, setup has still ended (R46)', async () => {
  const made = await ended('thirty-eight', 'save');
  const endedAt = await endedOf(made.householdId);
  await app.rows('delete from goals where household_id = $1', [made.householdId]);
  assert.deepEqual(await goalsOf(made.householdId), []);
  const home = await made.visitor.open('/');
  assert.deepEqual(await endedOf(made.householdId), endedAt, 'the date is as it was');
  assert.deepEqual(navOf(home.html)[2], { name: 'Goals', label: '', link: '/goals' }, 'Goals is still switched on');
  for (const path of [STEP_2, STEP_3]) assert.equal((await made.visitor.open(path)).path, '/', `${path} still opens Home, so setup has not started again`);
});

// Stage 2 builds Home once set up, and removes this mark. See R2 of 02_Specification/home-set-up.md.
test('T39: two members of a household whose setup has ended both see the same Home, with no setup steps (R47)', { todo: 'Home once set up is built with its own specification, home-set-up.md' }, async () => {
  const first = await ended('thirty-nine', 'save');
  const second = await joiner('thirty-nine.second', first.householdId);
  const main = (html) => visibleText(html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '');
  const homes = [await first.visitor.open('/'), await second.visitor.open('/')];
  assert.equal(main(homes[0].html), main(homes[1].html), 'the same Home');
  for (const home of homes) assert.deepEqual(stepsOf(home.html), [], 'with no setup steps');
});

test('T39: setup has ended for every member of the household (R47)', async () => {
  const first = await ended('thirty-nine.every', 'skip');
  const second = await joiner('thirty-nine.every.second', first.householdId);
  for (const member of [first, second]) {
    const home = await member.visitor.open('/');
    assert.equal(home.path, '/');
    assert.deepEqual(navOf(home.html)[2], { name: 'Goals', label: '', link: '/goals' });
    for (const path of [STEP_2, STEP_3]) assert.equal((await member.visitor.open(path)).path, '/');
  }
});

test('T40: one member adds the saving and another sets the goal, and each save is recorded under its member (R55, R57)', async () => {
  const first = await starter('forty');
  const second = await joiner('forty.second', first.householdId);
  assert.equal((await saveSaving(first.visitor)).path, STEP_3);
  const form = await second.visitor.open(STEP_3);
  assert.deepEqual(cardOf(form.html).fields[3].picks.map((p) => p.name), ['Test Saving'], 'the second member sees the saving the first one added');
  assert.equal((await saveGoal(second.visitor, {}, form)).path, '/');
  assert.deepEqual((await changesOf(first.householdId)).map((c) => [c.person_id, c.item, c.after]), [[first.personId, 'saving', 'Test Saving'], [second.personId, 'goal', 'Test Goal']]);
  assert.deepEqual((await balancesOf(first.householdId)).map((b) => b.entered_by), [first.personId]);
});

test('T41: steps 2 and 3 with a rename leave one row for each save, and each balance names who entered it (R56, R57)', async () => {
  const first = await starter('forty-one');
  const second = await joiner('forty-one.second', first.householdId);
  const started = new Date(Date.now() - 1000);
  await saveSaving(first.visitor, { name: 'Test Saving Once', amount: '100', date: day(-2) });
  await second.visitor.submit(await second.visitor.open(STEP_2), { name: 'Test Saving Twice', amount: '125' });
  await saveGoal(first.visitor, { name: 'Test Goal' });
  const changes = await changesOf(first.householdId);
  assert.deepEqual(changes.map((c) => [c.person_id, c.item, c.field, c.before, c.after]), [
    [first.personId, 'saving', 'name', null, 'Test Saving Once'],
    [second.personId, 'saving', 'name', 'Test Saving Once', 'Test Saving Twice'],
    [first.personId, 'goal', 'name', null, 'Test Goal'],
  ]);
  for (const change of changes) assert.ok(change.changed_at >= started && change.changed_at <= new Date(Date.now() + 1000), 'each row has the time');
  const balances = await balancesOf(first.householdId);
  assert.deepEqual(balances.map((b) => [b.amount, b.entered_by]), [['100.00', first.personId], ['125.00', second.personId]]);
  for (const balance of balances) assert.ok(balance.entered_at >= started && balance.entered_at <= new Date(Date.now() + 1000), 'each balance has the time it was entered');
});

test('T42: a skipped goal leaves a row in the record of changes, with the person and the time (R57)', async () => {
  const started = new Date(Date.now() - 1000);
  const made = await ended('forty-two', 'skip');
  const changes = await changesOf(made.householdId);
  assert.deepEqual(changes.map((c) => [c.person_id, c.item, c.field, c.before, c.after]), [
    [made.personId, 'saving', 'name', null, 'Test Saving'],
    [made.personId, 'setup', 'ended', null, 'goal skipped'],
  ]);
  assert.ok(changes[1].changed_at >= started && changes[1].changed_at <= new Date(Date.now() + 1000));
});

test('T43: a saving and a goal named with angle brackets show as typed, and no element is made from them (R58)', async () => {
  const { visitor, householdId } = await starter('forty-three');
  const savingName = '<b>Test</b> <img src=x onerror=alert(1)> & "Saving"';
  const goalName = '<i>Test</i> <script>alert(2)</script> & "Goal"';
  await saveSaving(visitor, { name: savingName });
  assert.deepEqual((await savingsOf(householdId)).map((s) => s.name), [savingName], 'stored exactly as typed');
  // The screens of this specification that show a name: step 2 opened through "Change", the list on step 3, and a refused step 3.
  const change = await visitor.open(STEP_2);
  assert.equal(typedOf(change.html).name, savingName, 'the step 2 form holds it as typed');
  const refused = await saveGoal(visitor, { name: goalName, date: '' });
  assert.equal(refused.path, STEP_3);
  assert.equal(cardOf(refused.html).fields[3].picks[0].name, savingName, 'the list on step 3 names it as typed');
  assert.equal(typedOf(refused.html).name, goalName, 'the refused form holds the goal\'s name as typed');
  for (const page of [change, refused]) {
    assert.doesNotMatch(page.html, /<b>Test<\/b>|<img src=x|<i>Test<\/i>|<script>alert\(2\)/, `${page.path} holds no element made from a name`);
  }
  assert.ok(refused.html.includes('&lt;b&gt;Test&lt;/b&gt; &lt;img src=x onerror=alert(1)&gt; &amp; '), 'the list shows the name as plain text');
  await saveGoal(visitor, { name: goalName });
  assert.deepEqual((await goalsOf(householdId)).map((g) => g.name), [goalName], 'the goal is stored exactly as typed');
  const home = await visitor.open('/');
  assert.doesNotMatch(home.html, /<b>Test<\/b>|<img src=x|<i>Test<\/i>|<script>alert\(2\)/, 'Home holds no element made from a name');
});

test('T44: a signed-in person cannot add a saving or a goal to a household they do not belong to (access rules)', async () => {
  const mine = await starter('forty-four.mine');
  const theirs = await starter('forty-four.theirs', 'saving');
  const before = { savings: await savingsOf(theirs.householdId), balances: await balancesOf(theirs.householdId), changes: await changesOf(theirs.householdId) };
  const step2 = await mine.visitor.open(STEP_2);
  for (const field of ['household', 'householdId', 'household_id', 'id', 'p_household']) {
    await mine.visitor.submit(step2, { name: 'Test Saving Taken', amount: '1', date: day(-1) }, { extra: { [field]: theirs.householdId } });
  }
  const step3 = await mine.visitor.open(STEP_3);
  for (const field of ['household', 'householdId', 'household_id', 'id']) {
    // The other household's saving is sent as ticked, too.
    await mine.visitor.submit(step3, { name: 'Test Goal Taken', target: '1', date: day(30) }, { extra: { press: 'save', saving: theirs.savingId, [field]: theirs.householdId } });
  }
  assert.deepEqual({ savings: await savingsOf(theirs.householdId), balances: await balancesOf(theirs.householdId), changes: await changesOf(theirs.householdId) }, before, 'nothing is saved to the other household, and nothing is recorded for it');
  assert.deepEqual(await goalsOf(theirs.householdId), []);
  assert.deepEqual(await linksOf(theirs.householdId), [], 'its saving counts toward no goal');
  assert.equal(await endedOf(theirs.householdId), null, 'and its setup has not ended');
  assert.deepEqual((await savingsOf(mine.householdId)).map((s) => s.name), ['Test Saving Taken'], 'the saving went to their own household, once');
  assert.deepEqual((await goalsOf(mine.householdId)).map((g) => g.name), ['Test Goal Taken'], 'and so did the goal');
  assert.deepEqual(await linksOf(mine.householdId), []);
});

test('T45: a member of one household is shown nothing of another household\'s savings (access rules)', async () => {
  const mine = await starter('forty-five.mine');
  const theirs = await starter('forty-five.theirs');
  await saveSaving(theirs.visitor, { name: 'Test Saving Theirs', amount: '777.77' });
  await saveSaving(mine.visitor, { name: 'Test Saving Mine', amount: '5' });
  for (const path of ['/', STEP_2, STEP_3]) {
    const page = await mine.visitor.open(path);
    assert.ok(!page.html.includes('Test Saving Theirs') && !page.html.includes('777.77'), `${path} shows nothing of the other household`);
  }
  assert.deepEqual(cardOf((await mine.visitor.open(STEP_3)).html).fields[3].picks.map((p) => p.name), ['Test Saving Mine']);
});

test('T49: the only names and figures in the page source of both forms are the ones the test gave (R66)', async () => {
  const { who, visitor, name } = await starter('forty-nine');
  const shell = (money) => `Home Start Home Money ${money} Support Settings Sign out Fledge Savings and goals Start Home Money ${money} Support Settings Sign out`;
  const newWords = `${shell('Savings Set up Goals Set up')} Home / Set up / Step 2 of 3 Add your first saving Name of the saving ${SAVING_HELP[0]} Amount $ ${SAVING_HELP[1]} Date the amount was true ${SAVING_HELP[2]} Save and continue Cancel`;
  const check = async ([path, fixed, names, values]) => {
    const page = await visitor.open(path);
    assert.equal(page.path, path);
    const body = visibleText(page.html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)[1]);
    assert.ok(body.includes(who.name) && body.includes(name), `${path} shows the two names the test gave`);
    let without = body;
    for (const given of [name, who.name, ...names]) without = without.split(given).join('');
    assert.equal(without.replace(/\s+/g, ' ').trim(), fixed, `${path}: every other word is fixed wording`);
    assert.deepEqual([...new Set(page.html.match(/Test (Person|Household|Saving|Goal) [A-Za-z0-9.-]+/g))].sort(), [name, who.name, ...names].sort(), `${path}: no name from anywhere else`);
    assert.deepEqual(typedOf(page.html), { name: '', date: '', ...values }, `${path}: the fields hold only what the test gave`);
    assert.ok(!page.html.includes(who.email), `${path}: not the person's address`);
    assert.doesNotMatch(page.html, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, `${path}: no address at all`);
    // The only figures a person sees are the step numbers of the trail. The "$" stands alone, with no figure beside it.
    assert.doesNotMatch(body.replace(/Step [23] of 3/, ''), /\d/, `${path}: no figure`);
    assert.doesNotMatch(body, /\$\s*\d|[€£]/, `${path}: no figure of money`);
  };
  await check([STEP_2, newWords, [], { amount: '' }]);
  await saveSaving(visitor, { name: 'Test Saving forty-nine', amount: '4,321.09', date: day(-1) });
  const changeWords = `${shell('Savings Goals Set up')} Home / Set up / Step 2 of 3 Add your first saving Name of the saving ${SAVING_HELP[0]} Amount $ ${SAVING_HELP[1]} Date the amount was true ${SAVING_HELP[2]} Save Cancel`;
  await check([STEP_2, changeWords, ['Test Saving forty-nine'], { name: 'Test Saving forty-nine', amount: '4321.09', date: day(-1) }]);
  const goalWords = `${shell('Savings Goals Set up')} Home / Set up / Step 3 of 3 Set your first goal Name of the goal ${GOAL_HELP[0]} Target amount $ ${GOAL_HELP[1]} Target date ${GOAL_HELP[2]} Savings that count toward this goal ${GOAL_HELP[3]} Save and finish Skip for now Cancel`;
  await check([STEP_3, goalWords, ['Test Saving forty-nine'], { target: '' }]);
});
