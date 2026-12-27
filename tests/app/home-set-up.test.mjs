// Home once set up and the five forms reached from it, as the built app does them.
// Run `npm run build` first, then `npm run test:app`.
// These are acceptance tests from 02_Specification/home-set-up.md, part 4. Each name starts with its number there.
// Google is a stand-in, the database is a throwaway one on this computer, and every address is a plain test address.
// The tests that need a real browser are in home-set-up-screens.test.mjs. The database rules are in tests/home-set-up.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { formWith, startApp, visibleText } from '../helpers/app.mjs';
import { day, endSetup, saves } from '../helpers/set-up-household.mjs';

let app = null;
let failure = null;

before(async () => {
  try { app = await startApp(); } catch (error) { failure = error; }
}, { timeout: 240000 });

after(async () => { if (app) await app.stop(); });

const ready = () => { if (failure) throw failure; return app; };

const ADD_SAVING = '/savings/add';
const ADD_GOAL = '/goals/add';
const balanceOf = (id) => `/savings/${id}/balance`;
const editSavingOf = (id) => `/savings/${id}/edit`;
const editGoalOf = (id) => `/goals/${id}/edit`;
const DISMISS = '/setup-line/dismiss';
const NOT_BUILT = 'This page is not built yet.';
const LINE_WITH_GOAL = 'Setup is complete. Savings and Goals are switched on.';
const LINE_NO_GOAL = 'Setup is complete. Savings is switched on. Add a goal when you are ready.';
const NO_GOAL = 'No goal yet. A goal has a name, a target amount and a date, and your savings can count toward it.';
const SAVING_HELP = ['What you call it, such as the account or the pot it sits in.', 'The balance as it stands. Type the figure from your own statement.', 'Today, unless you are reading it from an older statement.', 'Pick one goal, or No goal yet. A saving counts toward one goal at most.'];
const BALANCE_HELP = ['The balance as it stands now. The earlier amount is kept.', 'Today, unless you are reading it from an older statement.'];
const EDIT_SAVING_HELP = ['What you call it. Changing the name keeps every earlier amount.', 'Pick one goal, or No goal yet. Moving a saving changes both goals at once.'];
const GOAL_HELP = ['What you are saving toward.', 'How much the goal needs in all.', 'When you want to reach it.', 'A saving counts toward one goal at most.'];
const TAKEN = 'Already counts toward another goal';
const MESSAGES = {
  savingName: 'Enter a name for the saving.', long: 'Use 60 characters or fewer.', amount: 'Enter an amount. Use numbers only.', amountBig: 'Enter an amount under 1 billion.',
  date: 'Enter the date the amount was true.', dateRange: 'Use today or an earlier date.',
  goalName: 'Enter a name for the goal.', target: 'Enter a target amount. Use numbers only.', targetZero: 'Enter a target above zero.', targetDate: 'Enter a target date.', after: 'Use a date after today.',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// A date as Home writes it (R40), worked out here from the date the test gave.
const shown = (date) => { const [y, m, d] = date.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };

// What the stand-in for Google answers for one person.
const person = (key) => ({ sub: `stand-in-home-${key}`, email: `home.${key}@test.example`, email_verified: true, name: `Test Person ${key}` });
const idOf = async (who) => (await ready().rows('select id from people where email = $1', [who.email]))[0].id;

const savingsOf = (id) => ready().rows('select id, name from savings where household_id = $1 order by created_at, id', [id]);
const balancesOf = (id) => ready().rows('select id, saving_id, amount::text as amount, true_on::text as true_on, entered_by, entered_at from saving_balances where household_id = $1 order by entered_at, id', [id]);
const goalsOf = (id) => ready().rows('select id, name, target_amount::text as target_amount, target_date::text as target_date from goals where household_id = $1 order by created_at, id', [id]);
const linksOf = (id) => ready().rows('select goal_id, saving_id from goal_savings where household_id = $1 order by saving_id', [id]);
const changesOf = (id) => ready().rows('select * from change_log where household_id = $1 order by changed_at, id', [id]);
const everything = async (id) => ({ savings: await savingsOf(id), balances: await balancesOf(id), goals: await goalsOf(id), links: await linksOf(id), changes: await changesOf(id) });
const dismissedOf = async (householdId, personId) => (await ready().rows('select setup_line_dismissed_at as at from household_members where household_id = $1 and person_id = $2', [householdId, personId]))[0].at;

// The first person of a new household with a name, signed in. Setup has not ended.
async function starter(key) {
  const who = person(key);
  const { householdId } = await ready().invite(who.email);
  const name = `Test Household ${key}`;
  await app.rows('update households set name = $2 where id = $1', [householdId, name]);
  const visitor = app.visitor();
  await visitor.signIn(who);
  return { who, visitor, householdId, name, personId: await idOf(who) };
}

// A household whose setup has ended: with its first goal, which its first saving counts toward, or with the goal skipped.
async function household(key, options = {}) {
  const made = await starter(key);
  return { ...made, ...(await endSetup(app, made.householdId, made.personId, options)) };
}

// A person invited to a household that exists, signed in.
async function joiner(key, householdId) {
  const who = person(key);
  await ready().rows('insert into invitations (email, household_id) values ($1, $2)', [who.email, householdId]);
  const visitor = app.visitor();
  await visitor.signIn(who);
  return { who, visitor, householdId, personId: await idOf(who) };
}

const decode = (text) => text.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attribute = (tag, name) => { const found = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return found ? decode(found[1]) : undefined; };
const words = (html) => decode(visibleText(html ?? '')).replace(/&lt;/g, '<');
const mainOf = (html) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
const bodyOf = (html) => html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)?.[1] ?? '';
const linksIn = (html) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, a, text]) => ({ text: visibleText(text), href: attribute(a, 'href'), read: attribute(a, 'aria-label'), filled: /class="[^"]*\bpri\b/.test(a) }));

// Home once set up, as its page holds it: the title, the line, the tiles and the two parts with their rows.
function homeOf(html) {
  const main = mainOf(html);
  const line = main.match(/<div class="doneLine"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? null;
  const part = (id) => {
    const inner = main.match(new RegExp(`<section class="part" aria-labelledby="${id}"[^>]*>([\\s\\S]*?)</section>`))?.[1] ?? '';
    return {
      heading: visibleText(inner.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? ''),
      button: linksIn(inner.match(/<div class="partHead"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '')[0] ?? null,
      none: inner.match(/<p class="none"[^>]*>([\s\S]*?)<\/p>/) ? visibleText(inner.match(/<p class="none"[^>]*>([\s\S]*?)<\/p>/)[1]) : null,
      rows: [...inner.matchAll(/<li class="entry"[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
        const track = row.match(/<div class="track"([^>]*)>([\s\S]*?)<\/div>/);
        return {
          name: words(row.match(/<span class="entryName"[^>]*>([\s\S]*?)<\/span>/)?.[1]),
          amount: visibleText(row.match(/<span class="amount"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''),
          line: words(row.match(/<span class="fine"[^>]*>([\s\S]*?)<\/span>/)?.[1]),
          bar: track ? { role: attribute(track[1], 'role'), read: attribute(track[1], 'aria-label'), fill: track[2].match(/style="width:([^";]*)/)?.[1] ?? null } : null,
          buttons: linksIn(row),
        };
      }),
    };
  };
  return {
    title: visibleText(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''),
    under: words(main.match(/<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p class="sub"[^>]*>([\s\S]*?)<\/p>/)?.[1]),
    line: line === null ? null : { text: visibleText(line.match(/<p class="msg"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''), tick: /<p class="msg"[^>]*><svg\b/.test(line), button: visibleText(line.match(/<button\b[^>]*>([\s\S]*?)<\/button>/)?.[1] ?? ''), form: line.match(/<form\b[^>]*>/)?.[0] ?? '' },
    tiles: [...main.matchAll(/<div class="fig"[^>]*>([\s\S]*?)<\/div>/g)].map(([, tile]) => ['k', 'v', 's'].map((part) => words(tile.match(new RegExp(`<span class="${part}[^"]*"[^>]*>([\\s\\S]*?)</span>`))?.[1]))),
    tileMarkup: [...main.matchAll(/<div class="fig"[^>]*>([\s\S]*?)<\/div>/g)].map(([whole]) => whole),
    savings: part('savings-part'),
    goals: part('goals-part'),
    order: ['class="doneLine"', 'class="tiles"', 'id="savings-part"', 'id="goals-part"'].map((mark) => main.indexOf(mark)),
  };
}

// The navigation beside the page: each item with its label, whether it is a link, and whether it is the page in view.
function navOf(html) {
  const side = html.match(/<aside class="side"[^>]*>([\s\S]*?)<\/aside>/)?.[1] ?? '';
  return [...side.matchAll(/<(a|span) class="nav\b[^"]*"([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, attributes, inner]) => ({
    name: visibleText(inner.replace(/<span class="pill"[\s\S]*$/, '')),
    label: visibleText(inner.match(/<span class="pill"[^>]*>([\s\S]*)$/)?.[1] ?? ''),
    link: tag === 'a' ? attribute(attributes, 'href') : null,
    inView: /aria-current="page"/.test(attributes),
  }));
}

// The three steps of the first-visit Home, when it shows them.
const stepsOf = (html) => [...(html.match(/<ol class="steps"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '').matchAll(/<li\b([^>]*)>/g)].map(([, attributes]) => ({ current: /aria-current="step"/.test(attributes) }));

const open = async (visitor, path = '/') => { const page = await visitor.open(path); assert.equal(page.status, 200, `${path} opens`); return page; };
const home = async (visitor) => homeOf((await open(visitor)).html);

test('T1: a visitor with no session is sent to the sign-in screen from Home and from each of the five forms (R1, R51)', async () => {
  const mine = await household('one');
  const visitor = ready().visitor();
  const before = await everything(mine.householdId);
  for (const path of ['/', ADD_SAVING, balanceOf(mine.savingId), editSavingOf(mine.savingId), ADD_GOAL, editGoalOf(mine.goalId)]) {
    assert.equal((await visitor.open(path)).path, '/sign-in', path);
    const sent = await visitor.post(path, { name: 'Test Saving Nobody', amount: '1', date: day(-1), target: '1' });
    assert.ok(sent.status === 403 || sent.headers.get('location')?.endsWith('/sign-in'), `${path}: a save with no session saves nothing`);
  }
  const pressed = await visitor.post(DISMISS);
  assert.ok(pressed.headers.get('location')?.endsWith('/sign-in'), '"Dismiss" with no session is sent to the sign-in screen');
  assert.deepEqual(await everything(mine.householdId), before);
  assert.equal(await dismissedOf(mine.householdId, mine.personId), null);
});

test('T2: once setup has ended, by a save and by a skip, Home shows no setup steps, its title, the household name and the top bar (R2, R3, R5, R6)', async () => {
  for (const goal of [true, false]) {
    const mine = await household(`two.${goal ? 'save' : 'skip'}`, { goal });
    const page = await open(mine.visitor);
    assert.equal(page.path, '/');
    assert.deepEqual(stepsOf(page.html), [], 'no setup steps');
    assert.doesNotMatch(page.html, /<h2\b[^>]*>Set up<\/h2>|More about setup/);
    assert.ok(!page.text.includes(NOT_BUILT), 'no page stands in');
    const read = homeOf(page.html);
    assert.deepEqual([read.title, read.under], ['Home', mine.name], 'the title, with the household name under it');
    assert.equal((page.html.match(/<h1\b/g) ?? []).length, 1);
    const bar = page.html.match(/<div class="bar"[^>]*>([\s\S]*?)<\/div>/)[1];
    assert.equal(visibleText(bar), `${mine.name} ${mine.who.name} Sign out`, 'the top bar');
    assert.match(bar, /<form action="\/sign-out" method="post"><button[^>]*>Sign out<\/button><\/form>/);
  }
});

test('T3: two members of a household whose setup has ended both see Home once set up, twice, with the same figures (R2)', async () => {
  const first = await household('three');
  const second = await joiner('three.second', first.householdId);
  const seen = [];
  for (const member of [first, second, first, second]) {
    const read = await home(member.visitor);
    assert.equal(read.title, 'Home');
    assert.notEqual(read.line, null);
    seen.push(JSON.stringify([read.under, read.tiles, read.savings, read.goals]));
  }
  assert.equal(new Set(seen).size, 1, 'the same Home each time');
  assert.match(seen[0], /\$100\.00/);
});

test('T4, T6: Home holds no field to type in, and its one filled button reads "Add a saving" (R4, R8, R22)', async () => {
  const withGoal = await household('four');
  const noGoal = await household('four.none', { goal: false });
  const dismissed = await household('four.dismissed');
  await dismissed.visitor.post(DISMISS);
  for (const [what, mine, line] of [['with a goal', withGoal, true], ['with no goal', noGoal, true], ['with the line dismissed', dismissed, false]]) {
    const page = await open(mine.visitor);
    assert.equal(homeOf(page.html).line !== null, line, what);
    const body = bodyOf(page.html);
    assert.doesNotMatch(body, /<(textarea|select)\b/, `${what}: nothing to type in`);
    assert.doesNotMatch(body, /<input\b(?![^>]*type="hidden")/, `${what}: no field`);
    const filled = [...body.matchAll(/<(a|button)\b[^>]*class="[^"]*\bpri\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , text]) => visibleText(text));
    assert.deepEqual(filled, ['Add a saving'], `${what}: one filled button`);
    const read = homeOf(page.html);
    assert.deepEqual([read.savings.heading, read.savings.button.text, read.savings.button.filled], ['Savings', 'Add a saving', true]);
    for (const button of [read.goals.button, ...read.savings.rows.flatMap((r) => r.buttons), ...read.goals.rows.flatMap((r) => r.buttons)]) assert.equal(button.filled, false, `${what}: "${button.text}" is outlined`);
  }
});

test('T5: under the title come the line, then the tiles, then Savings, then Goals (R7)', async () => {
  const mine = await household('five');
  const { order } = await home(mine.visitor);
  assert.ok(order.every((at) => at > 0), 'all four parts show');
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'in this order');
});

test('T7: the line has its own wording with a goal and with none, a tick and a "Dismiss" button (R9, R10, R11)', async () => {
  const withGoal = await household('seven');
  const noGoal = await household('seven.none', { goal: false });
  for (const [mine, text] of [[withGoal, LINE_WITH_GOAL], [noGoal, LINE_NO_GOAL]]) {
    const { line } = await home(mine.visitor);
    assert.deepEqual([line.text, line.tick, line.button], [text, true, 'Dismiss']);
    assert.equal(attribute(line.form, 'method'), 'post');
    assert.equal(attribute(line.form, 'action'), DISMISS, 'a plain form, so it works without page scripts (R12)');
  }
});

test('T9: "Dismiss" opens the same Home without the line, and it stays gone in a second browser (R12, R14)', async () => {
  const mine = await household('nine');
  const before = await home(mine.visitor);
  const pressed = await mine.visitor.post(DISMISS);
  assert.equal(pressed.status, 303);
  assert.equal(new URL(pressed.headers.get('location'), app.origin).pathname, '/', 'it opens Home');
  const after = await home(mine.visitor);
  assert.equal(after.line, null, 'without the line');
  assert.deepEqual([after.title, after.under, after.tiles, after.savings, after.goals], [before.title, before.under, before.tiles, before.savings, before.goals], 'and the same Home otherwise');
  assert.equal((await home(mine.visitor)).line, null, 'on the next visit too');
  const second = app.visitor();
  await second.signIn(mine.who);
  assert.equal((await home(second)).line, null, 'and on another device');
  assert.notEqual(await dismissedOf(mine.householdId, mine.personId), null);
  // A second press, from a page opened before the first, changes nothing.
  const at = await dismissedOf(mine.householdId, mine.personId);
  assert.equal((await second.post(DISMISS)).status, 303);
  assert.deepEqual(await dismissedOf(mine.householdId, mine.personId), at);
});

test('T10, T61: one member dismisses the line, the other still sees it, and no row is written in the record of changes (R13, R96)', async () => {
  const first = await household('ten');
  const second = await joiner('ten.second', first.householdId);
  const before = await changesOf(first.householdId);
  await first.visitor.post(DISMISS);
  assert.equal((await home(first.visitor)).line, null);
  for (let visit = 0; visit < 2; visit += 1) assert.equal((await home(second.visitor)).line?.text, LINE_WITH_GOAL, 'the second member sees the line both times');
  assert.equal(await dismissedOf(first.householdId, second.personId), null);
  assert.deepEqual(await changesOf(first.householdId), before, 'the dismissal is not a change to the household');
});

test('T57: a request to dismiss the line that comes from another site is refused (R91)', async () => {
  const mine = await household('fifty-seven.dismiss');
  for (const origin of ['https://elsewhere.example', app.origin.replace('127.0.0.1', 'localhost'), 'null', null]) {
    const reply = await mine.visitor.request(DISMISS, { method: 'POST', headers: origin === null ? {} : { origin } });
    assert.equal(reply.status, 403, `refused from ${origin}`);
  }
  assert.equal(await dismissedOf(mine.householdId, mine.personId), null);
  assert.notEqual((await home(mine.visitor)).line, null, 'the line still shows');
  assert.equal((await mine.visitor.request(DISMISS)).status, 405, 'and opening the address changes nothing');
  assert.equal(await dismissedOf(mine.householdId, mine.personId), null);
});

test('T11: the three tiles show their labels in order, and no tile is a button or a link (R15)', async () => {
  const mine = await household('eleven');
  const read = await home(mine.visitor);
  assert.deepEqual(read.tiles.map(([label]) => label), ['Total saved', 'Still needed for goals', 'Last updated']);
  for (const tile of read.tileMarkup) assert.doesNotMatch(tile, /<(a|button|input|summary)\b|role="(button|link)"|tabindex|href=/);
  const tiles = mainOf((await open(mine.visitor)).html).match(/<div class="tiles"[^>]*>([\s\S]*?)<section/)[1];
  assert.doesNotMatch(tiles, /<(a|button)\b/);
});

test('T12: Home shows the amount with the later date, then the one entered last on one date (R16)', async () => {
  const mine = await household('twelve', { goal: false, amount: '100', on: day(-10) });
  const row = async () => { const [saving] = (await home(mine.visitor)).savings.rows; return [saving.amount, saving.line]; };
  const by = `by ${mine.who.name}. Counts toward no goal yet.`;
  await saves.addBalance(app, mine.personId, mine.householdId, mine.savingId, '250', day(-5));
  assert.deepEqual(await row(), ['$250.00', `Updated ${shown(day(-5))} ${by}`], 'the later date');
  await saves.addBalance(app, mine.personId, mine.householdId, mine.savingId, '300', day(-5));
  assert.deepEqual(await row(), ['$300.00', `Updated ${shown(day(-5))} ${by}`], 'on one date, the one entered last');
  await saves.addBalance(app, mine.personId, mine.householdId, mine.savingId, '1', day(-7));
  assert.deepEqual(await row(), ['$300.00', `Updated ${shown(day(-5))} ${by}`], 'an older date changes nothing on Home (R69)');
});

test('T13: "Total saved" shows $100.00 across 1 saving, then $150.00 across 2 savings (R17)', async () => {
  const mine = await household('thirteen', { goal: false });
  assert.deepEqual((await home(mine.visitor)).tiles[0], ['Total saved', '$100.00', 'across 1 saving']);
  await saves.addSaving(app, mine.personId, mine.householdId, { amount: '50' });
  assert.deepEqual((await home(mine.visitor)).tiles[0], ['Total saved', '$150.00', 'across 2 savings']);
});

test('T14: "Still needed for goals" shows $400.00 across 1 goal, then $600.00 across 2 goals (R18)', async () => {
  const mine = await household('fourteen');
  assert.deepEqual((await home(mine.visitor)).tiles[1], ['Still needed for goals', '$400.00', 'across 1 goal']);
  await saves.addGoal(app, mine.personId, mine.householdId, { target: '200' });
  assert.deepEqual((await home(mine.visitor)).tiles[1], ['Still needed for goals', '$600.00', 'across 2 goals']);
});

test('T15: with no goal, the tile reads "No goal yet", and the Goals part shows its sentence, no row and no bar (R19, R38)', async () => {
  const mine = await household('fifteen', { goal: false });
  const page = await open(mine.visitor);
  const read = homeOf(page.html);
  assert.deepEqual(read.tiles[1], ['Still needed for goals', 'No goal yet', 'Add one to see what it needs.']);
  assert.deepEqual([read.goals.heading, read.goals.button.text, read.goals.none, read.goals.rows], ['Goals', 'Add a goal', NO_GOAL, []]);
  assert.doesNotMatch(page.html, /class="track"/, 'no bar');
  assert.equal(read.savings.rows[0].line.endsWith('Counts toward no goal yet.'), true);
});

test('T16, T17: "Last updated" shows the later date and the member who entered it, then the later entry on one date (R20, R21, R27)', async () => {
  const first = await household('sixteen', { goal: false, on: day(-6) });
  const second = await joiner('sixteen.second', first.householdId);
  const added = await saves.addSaving(app, second.personId, first.householdId, { on: day(-2) });
  assert.deepEqual((await home(first.visitor)).tiles[2], ['Last updated', shown(day(-2)), `by ${second.who.name}`], 'the later date, with the name Google gave');
  // T17: both current amounts on one date. The first member enters theirs last.
  await saves.addBalance(app, first.personId, first.householdId, first.savingId, '101', day(-2));
  assert.deepEqual((await home(second.visitor)).tiles[2], ['Last updated', shown(day(-2)), `by ${first.who.name}`]);
  await saves.addBalance(app, second.personId, first.householdId, added, '51', day(-2));
  assert.deepEqual((await home(second.visitor)).tiles[2], ['Last updated', shown(day(-2)), `by ${second.who.name}`]);
});

test('T18: three savings and three goals show in the order they were added, not in order of name (R23, R30)', async () => {
  const mine = await household('eighteen', { saving: 'Test Saving M', goalName: 'Test Goal M' });
  for (const letter of ['Z', 'A']) {
    await saves.addSaving(app, mine.personId, mine.householdId, { name: `Test Saving ${letter}` });
    await saves.addGoal(app, mine.personId, mine.householdId, { name: `Test Goal ${letter}` });
  }
  const read = await home(mine.visitor);
  assert.deepEqual(read.savings.rows.map((r) => r.name), ['Test Saving M', 'Test Saving Z', 'Test Saving A']);
  assert.deepEqual(read.goals.rows.map((r) => r.name), ['Test Goal M', 'Test Goal Z', 'Test Goal A']);
});

test('T19: a saving\'s row shows its name, its amount, "Updated", the date, "by" a name, and the goal it counts toward or none (R24, R25, R26)', async () => {
  const mine = await household('nineteen', { on: day(-4) });
  await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Free', amount: '50', on: day(-3) });
  const { rows } = (await home(mine.visitor)).savings;
  assert.deepEqual(rows.map((r) => [r.name, r.amount, r.line]), [
    ['Test Saving', '$100.00', `Updated ${shown(day(-4))} by ${mine.who.name}. Counts toward Test Goal.`],
    ['Test Saving Free', '$50.00', `Updated ${shown(day(-3))} by ${mine.who.name}. Counts toward no goal yet.`],
  ]);
});

test('T20: each saving has "Update balance" and "Edit saving", each goal has "Edit goal", and each is read with its row\'s name (R28, R31, R47)', async () => {
  const mine = await household('twenty');
  const secondSaving = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Two' });
  const secondGoal = await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Two' });
  let read = await home(mine.visitor);
  assert.deepEqual(read.savings.rows.map((r) => r.buttons.map((b) => [b.text, b.read, b.href])), [
    [['Update balance', 'Update balance: Test Saving', balanceOf(mine.savingId)], ['Edit saving', 'Edit saving: Test Saving', editSavingOf(mine.savingId)]],
    [['Update balance', 'Update balance: Test Saving Two', balanceOf(secondSaving)], ['Edit saving', 'Edit saving: Test Saving Two', editSavingOf(secondSaving)]],
  ]);
  assert.deepEqual(read.goals.rows.map((r) => r.buttons.map((b) => [b.text, b.read, b.href])), [
    [['Edit goal', 'Edit goal: Test Goal', editGoalOf(mine.goalId)]],
    [['Edit goal', 'Edit goal: Test Goal Two', editGoalOf(secondGoal)]],
  ]);
  // Two savings and two goals with one name each: no two rows read the same.
  await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving' });
  await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal' });
  read = await home(mine.visitor);
  const reads = [...read.savings.rows, ...read.goals.rows].flatMap((r) => r.buttons.map((b) => b.read));
  assert.equal(new Set(reads).size, reads.length, `no two buttons read the same: ${reads.join(' | ')}`);
  for (const button of [...read.savings.rows, ...read.goals.rows].flatMap((r) => r.buttons)) assert.ok(button.read.startsWith(`${button.text}: `), 'the words on the button come first in what is read');
});

test('T21: the Goals part has its heading and "Add a goal", and a row has the name, a bar and a sentence with the drawn words (R29, R31, R32)', async () => {
  const mine = await household('twenty-one');
  const { goals } = await home(mine.visitor);
  assert.deepEqual([goals.heading, goals.button.text, goals.button.href, goals.none], ['Goals', 'Add a goal', ADD_GOAL, null]);
  assert.equal(goals.rows.length, 1);
  const [row] = goals.rows;
  assert.equal(row.name, 'Test Goal');
  assert.notEqual(row.bar, null, 'a progress bar');
  assert.equal(row.line, `$100.00 saved of $500.00, by ${shown(day(30))}. $400.00 still needed.`);
  assert.deepEqual(row.buttons.map((b) => b.text), ['Edit goal']);
});

test('T22: a goal of 500 with 100 and 50 shows $150.00 saved, $350.00 needed and a bar at 30 percent, and a goal with no saving an empty bar (R33, R34, R35)', async () => {
  const mine = await household('twenty-two');
  await saves.addSaving(app, mine.personId, mine.householdId, { amount: '50', goal: mine.goalId });
  await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Free', amount: '75' });
  await saves.addGoal(app, mine.personId, mine.householdId, { target: '200', on: day(60) });
  const { rows } = (await home(mine.visitor)).goals;
  assert.equal(rows[0].line, `$150.00 saved of $500.00, by ${shown(day(30))}. $350.00 still needed.`);
  assert.deepEqual(rows[0].bar, { role: 'img', read: '30 percent of the target is saved.', fill: '30%' }, 'assistive technology is given the same share in words');
  assert.equal(rows[1].line, `$0.00 saved of $200.00, by ${shown(day(60))}. $200.00 still needed.`);
  assert.deepEqual(rows[1].bar, { role: 'img', read: '0 percent of the target is saved.', fill: '0%' });
});

test('T23: a goal that is passed shows $0.00 still needed and a full bar, and a goal whose date has passed shows the same row, with no tag (R34, R35, R37)', async () => {
  const mine = await household('twenty-three', { amount: '150', target: '100' });
  const late = await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Late', target: '200' });
  await app.rows('update goals set target_date = $2 where id = $1', [late, day(-20)]);
  const page = await open(mine.visitor);
  const { rows } = homeOf(page.html).goals;
  assert.equal(rows[0].line, `$150.00 saved of $100.00, by ${shown(day(30))}. $0.00 still needed.`);
  assert.deepEqual(rows[0].bar, { role: 'img', read: '100 percent of the target is saved.', fill: '100%' });
  assert.equal(rows[1].line, `$0.00 saved of $200.00, by ${shown(day(-20))}. $200.00 still needed.`);
  const goalsPart = mainOf(page.html).match(/<section class="part" aria-labelledby="goals-part"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.equal(visibleText(goalsPart), `Goals Add a goal Test Goal ${rows[0].line} Edit goal Test Goal Late ${rows[1].line} Edit goal`, 'no tag and no other wording');
  assert.doesNotMatch(goalsPart, /class="(pill|good|tag)"/);
  assert.equal(homeOf(page.html).tiles[1][1], '$200.00', 'a goal that is passed takes nothing off what the other needs');
});

test('T25: an amount shows as "$1,250.50", and a date as a short month, the day and the year (R39, R40)', async () => {
  // A balance cannot be dated ahead of today, so the date of January 5 is given a year that has passed.
  // The goal carries January 5, 2027. Both are written by the same code, and tests/home-set-up.test.mjs checks its words.
  const mine = await household('twenty-five', { amount: '1250.5', on: '2026-01-05', target: '2000', targetOn: '2027-01-05' });
  const read = await home(mine.visitor);
  assert.equal(read.savings.rows[0].amount, '$1,250.50');
  assert.equal(read.savings.rows[0].line, `Updated Jan 5, 2026 by ${mine.who.name}. Counts toward Test Goal.`);
  assert.deepEqual(read.tiles, [['Total saved', '$1,250.50', 'across 1 saving'], ['Still needed for goals', '$749.50', 'across 1 goal'], ['Last updated', 'Jan 5, 2026', `by ${mine.who.name}`]]);
  assert.equal(read.goals.rows[0].line, '$1,250.50 saved of $2,000.00, by Jan 5, 2027. $749.50 still needed.');
});

test('T26: savings of 0.10 and 0.20 total $0.30 (R41)', async () => {
  const mine = await household('twenty-six', { goal: false, amount: '0.10' });
  await saves.addSaving(app, mine.personId, mine.householdId, { amount: '0.20' });
  assert.deepEqual((await home(mine.visitor)).tiles[0], ['Total saved', '$0.30', 'across 2 savings']);
});

test('T27: the only names and figures in the page source of Home are the ones the test gave, or sums of them (R42)', async () => {
  const mine = await household('twenty-seven', { saving: 'Test Saving twenty-seven', amount: '4321.09', on: day(-3), goalName: 'Test Goal twenty-seven', target: '5000', targetOn: day(45) });
  const page = await open(mine.visitor);
  const body = visibleText(bodyOf(page.html));
  const frame = 'Home Start Home Money Savings Goals Support Settings Sign out Fledge Savings and goals Start Home Money Savings Goals Support Settings Sign out';
  const fixed = `${frame} Home ${LINE_WITH_GOAL} Dismiss Total saved $4,321.09 across 1 saving Still needed for goals $678.91 across 1 goal Last updated ${shown(day(-3))} by Savings Add a saving $4,321.09 Updated ${shown(day(-3))} by . Counts toward . Update balance Edit saving Goals Add a goal $4,321.09 saved of $5,000.00, by ${shown(day(45))}. $678.91 still needed. Edit goal`;
  let without = body;
  for (const given of [mine.name, mine.who.name, 'Test Saving twenty-seven', 'Test Goal twenty-seven']) without = without.split(given).join('');
  assert.equal(without.replace(/\s+/g, ' ').trim(), fixed, 'every other word is fixed wording, and every figure is one the test gave or a sum of them');
  assert.deepEqual([...new Set(page.html.match(/Test (Person|Household|Saving|Goal) [A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*/g))].sort(), [mine.name, mine.who.name, 'Test Saving twenty-seven', 'Test Goal twenty-seven'].sort(), 'no name from anywhere else');
  assert.ok(!page.html.includes(mine.who.email), 'not the person\'s address');
  assert.doesNotMatch(page.html, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'no address at all');
  // The share the bar shows is worked out from the same figures: 4321.09 of 5000 is 86 percent.
  assert.deepEqual(homeOf(page.html).goals.rows[0].bar, { role: 'img', read: '86 percent of the target is saved.', fill: '86%' });
});

test('T30: the navigation marks Home as in view, all four are links with no label, and three open the short page that leads back to Home (R48, R49)', async () => {
  for (const goal of [true, false]) {
    const mine = await household(`thirty.${goal}`, { goal });
    const page = await open(mine.visitor);
    assert.deepEqual(navOf(page.html), [
      { name: 'Home', label: '', link: '/', inView: true },
      { name: 'Savings', label: '', link: '/savings', inView: false },
      { name: 'Goals', label: '', link: '/goals', inView: false },
      { name: 'Settings', label: '', link: '/settings', inView: false },
    ]);
    for (const path of ['/savings', '/goals', '/settings']) {
      const short = await open(mine.visitor, path);
      assert.ok(short.text.includes(NOT_BUILT), path);
      assert.match(short.html, /<main\b[^>]*>[\s\S]*?<a\b[^>]*href="\/"[^>]*>Back to Home<\/a>/);
      assert.equal(navOf(short.html).find((item) => item.inView)?.link, path);
    }
    assert.equal((await open(mine.visitor, '/')).path, '/');
  }
});

test('T31: "Sign out" ends the session and opens the sign-in screen, and Home then opens it too (R50)', async () => {
  const mine = await household('thirty-one');
  await open(mine.visitor);
  const out = await mine.visitor.post('/sign-out');
  assert.equal(new URL(out.headers.get('location'), app.origin).pathname, '/sign-in');
  assert.equal(mine.visitor.hasSession(), false);
  assert.equal((await mine.visitor.open('/')).path, '/sign-in');
});

// The five forms.

// The form card on a page: each field with its label, its input or its list, and the line of help or the message under it.
function cardOf(html) {
  const card = html.match(/<form class="formCard"[^>]*>([\s\S]*?)<\/form>/)?.[1] ?? '';
  const fields = [...card.matchAll(/<div class="f"[^>]*>([\s\S]*?)(?=<div class="f"|<div class="acts")/g)].map(([, inner]) => {
    const list = inner.match(/<select\b([^>]*)>([\s\S]*?)<\/select>/);
    const input = list ? `<select${list[1]}>` : inner.match(/<input\b[^>]*>/)?.[0] ?? '';
    const options = list ? [...list[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)].map(([, option, text]) => ({ value: attribute(option, 'value') ?? '', text: words(text), picked: /\sselected\b/.test(option) })) : [];
    const message = inner.match(/<p class="e"[^>]*>([\s\S]*?)<\/p>/);
    return {
      label: visibleText(inner.match(/<(label|span) class="l"[^>]*>([\s\S]*?)<\/\1>/)?.[2] ?? ''),
      labelFor: attribute(inner.match(/<label class="l"[^>]*>/)?.[0] ?? '', 'for'),
      id: attribute(input, 'id'),
      name: attribute(input, 'name'),
      type: list ? 'list' : attribute(input, 'type'),
      value: list ? (options.find((o) => o.picked) ?? options[0])?.value ?? '' : attribute(input, 'value') ?? '',
      options,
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
        return { name: words(row.match(/<span class="pickName"[^>]*>([\s\S]*?)<\/span>/)?.[1]), value: attribute(box, 'value'), box: attribute(box, 'type') === 'checkbox', ticked: /\schecked\b/.test(box), off: /\sdisabled\b/.test(box) && /\boff\b/.test(classes), why: visibleText(row.match(/<span class="why"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? '') };
      }),
    };
  });
  const buttons = [...(card.match(/<div class="acts"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '').matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, a, text]) => ({ text: visibleText(text), tag, href: attribute(a, 'href'), filled: /class="[^"]*\bpri\b/.test(a) }));
  const main = mainOf(html);
  return {
    trail: words(main.match(/<p class="crumb"[^>]*>([\s\S]*?)<\/p>/)?.[1]),
    heading: words(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1]),
    fields, buttons,
    item: attribute(card.match(/<input\b[^>]*name="item"[^>]*>/)?.[0] ?? '', 'value'),
  };
}

const messagesOf = (html) => Object.fromEntries(cardOf(html).fields.filter((f) => f.message).map((f) => [f.name ?? f.label, f.message]));
const typedOf = (html) => Object.fromEntries(cardOf(html).fields.filter((f) => f.name && f.type !== 'checkbox').map((f) => [f.name, f.value]));

// Fills in a form and presses its save button, as a browser with page scripts off would.
const save = async (visitor, path, typed, options) => visitor.submit(await open(visitor, path), typed, options);

// Sends a form as `submit` does, and returns the app's reply itself, so its address and its cookies can be read.
async function rawSubmit(visitor, page, typed) {
  const form = formWith(page.html, Object.keys(typed)[0]);
  const body = new FormData();
  for (const [name, value] of form.fields) body.append(name, name in typed ? typed[name] : value);
  return visitor.request(form.action || page.path, { method: 'POST', headers: { origin: visitor.origin }, body });
}

// The five forms of a household, each with values that save: its address, the field its form is found by, and what to type.
const formsOf = (mine) => [
  { what: 'Add a saving', path: ADD_SAVING, typed: { name: 'Test Saving Added', amount: '75', date: day(-1) }, wrong: { name: 'Test Saving Kept Private', amount: 'not-a-figure-4411', date: '2026-02-30' } },
  { what: 'Update the balance', path: balanceOf(mine.savingId), typed: { amount: '140', date: day(0) }, wrong: { amount: 'not-a-figure-5522', date: '2026-02-31' } },
  { what: 'Edit the saving', path: editSavingOf(mine.savingId), typed: { name: 'Test Saving Edited' }, wrong: { name: 'Test Saving Kept Private '.padEnd(61, 'x') } },
  { what: 'Add a goal', path: ADD_GOAL, typed: { name: 'Test Goal Added', target: '900', date: day(90) }, wrong: { name: 'Test Goal Kept Private', target: 'not-a-figure-6633', date: '2026-02-30' } },
  { what: 'Edit the goal', path: editGoalOf(mine.goalId), typed: { name: 'Test Goal Edited', target: '650', date: day(40) }, wrong: { name: 'Test Goal Kept Private', target: 'not-a-figure-7744', date: '2026-02-31' } },
];

test('T28: each of the five form buttons on Home opens its form, for that row\'s saving or goal, at an address of its own (R43, R44, R45, R46)', async () => {
  const mine = await household('twenty-eight');
  const read = await home(mine.visitor);
  const buttons = [read.savings.button, ...read.savings.rows[0].buttons, read.goals.button, ...read.goals.rows[0].buttons];
  assert.deepEqual(buttons.map((b) => [b.text, b.href]), [['Add a saving', ADD_SAVING], ['Update balance', balanceOf(mine.savingId)], ['Edit saving', editSavingOf(mine.savingId)], ['Add a goal', ADD_GOAL], ['Edit goal', editGoalOf(mine.goalId)]]);
  assert.equal(new Set(buttons.map((b) => b.href)).size, 5, 'each form has its own address');
  const opened = [];
  for (const button of buttons) {
    const page = await open(mine.visitor, button.href);
    assert.equal(page.path, button.href);
    opened.push(cardOf(page.html));
  }
  assert.deepEqual(opened.map((card) => [card.heading, card.trail, card.item]), [
    ['Add a saving', 'Home / Savings / Add a saving', undefined],
    ['Update the balance', 'Home / Savings / Test Saving', mine.savingId],
    ['Edit the saving', 'Home / Savings / Test Saving', mine.savingId],
    ['Add a goal', 'Home / Goals / Add a goal', undefined],
    ['Edit the goal', 'Home / Goals / Test Goal', mine.goalId],
  ]);
  // Opened with its saved values (R44, R45).
  assert.deepEqual(typedOf((await open(mine.visitor, editSavingOf(mine.savingId))).html), { name: 'Test Saving', goal: mine.goalId });
  assert.deepEqual(typedOf((await open(mine.visitor, editGoalOf(mine.goalId))).html), { name: 'Test Goal', target: '500.00', date: day(30) });
  // The form of a second saving is that saving's own.
  const second = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Two' });
  assert.deepEqual([cardOf((await open(mine.visitor, balanceOf(second))).html).trail, cardOf((await open(mine.visitor, editSavingOf(second))).html).item], ['Home / Savings / Test Saving Two', second]);
});

test('T29: each of the five forms opens Home when it is saved and when it is canceled, and the cancel changes nothing (R46, R54)', async () => {
  const mine = await household('twenty-nine');
  for (const form of formsOf(mine)) {
    const saved = await save(mine.visitor, form.path, form.typed);
    assert.equal(saved.path, '/', `${form.what}: a save opens Home`);
    assert.equal(homeOf(saved.html).title, 'Home');
    const before = await everything(mine.householdId);
    const again = await open(mine.visitor, form.path);
    const cancel = cardOf(again.html).buttons.find((b) => b.text === 'Cancel');
    assert.deepEqual([cancel.tag, cancel.href], ['a', '/'], `${form.what}: "Cancel" is a link to Home, so what was typed is never sent`);
    assert.equal((await open(mine.visitor, cancel.href)).path, '/');
    assert.deepEqual(await everything(mine.householdId), before, `${form.what}: the cancel changes nothing`);
  }
  assert.deepEqual((await savingsOf(mine.householdId)).map((s) => s.name), ['Test Saving Edited', 'Test Saving Added']);
  assert.deepEqual((await goalsOf(mine.householdId)).map((g) => [g.name, g.target_amount, g.target_date]), [['Test Goal Edited', '650.00', day(40)], ['Test Goal Added', '900.00', day(90)]]);
});

test('T32: before setup has ended, the address of each of the five forms opens Home, with the current step marked (R52)', async () => {
  const mine = await starter('thirty-two');
  const check = async (step, ids) => {
    const before = await everything(mine.householdId);
    for (const path of [ADD_SAVING, balanceOf(ids.saving), editSavingOf(ids.saving), ADD_GOAL, editGoalOf(ids.goal)]) {
      const page = await open(mine.visitor, path);
      assert.equal(page.path, '/', `${path} opens Home`);
      assert.equal(stepsOf(page.html).findIndex((s) => s.current) + 1, step, `step ${step} is marked`);
      // A save sent to the address saves nothing either.
      const sent = await mine.visitor.post(path, { name: 'Test Saving Early', amount: '5', date: day(-1), target: '5' });
      assert.ok(sent.status >= 300, `${path}: a save is not taken`);
    }
    assert.deepEqual(await everything(mine.householdId), before);
  };
  await check(2, { saving: randomUUID(), goal: randomUUID() });
  const [{ id: saving }] = await app.rows("insert into savings (household_id, name) values ($1, 'Test Saving') returning id", [mine.householdId]);
  await check(3, { saving, goal: randomUUID() });
});

test('T33: an address that names a saving or a goal the household does not have opens the page-not-found screen, the same each time (R53)', async () => {
  const mine = await household('thirty-three');
  const theirs = await household('thirty-three.theirs', { saving: 'Test Saving Theirs', goalName: 'Test Goal Theirs' });
  const seen = [];
  for (const ids of [{ saving: theirs.savingId, goal: theirs.goalId }, { saving: randomUUID(), goal: randomUUID() }, { saving: 'not-an-identifier', goal: '0' }]) {
    for (const path of [balanceOf(ids.saving), editSavingOf(ids.saving), editGoalOf(ids.goal)]) {
      const page = await mine.visitor.open(path);
      assert.equal(page.status, 404, path);
      assert.ok(!page.html.includes('Test Saving Theirs') && !page.html.includes('Test Goal Theirs') && !page.html.includes('Test Household thirty-three.theirs'), `${path} tells nothing about another household`);
      seen.push(page.text);
    }
  }
  assert.equal(new Set(seen).size, 1, 'it is the same page each time');
  assert.equal((await open(mine.visitor, balanceOf(mine.savingId))).status, 200, 'their own saving opens');
});

test('T57: a request to save that comes from another site is refused by each of the five forms, and nothing changes (R91)', async () => {
  const mine = await household('fifty-seven');
  const before = await everything(mine.householdId);
  for (const form of formsOf(mine)) {
    const page = await open(mine.visitor, form.path);
    for (const origin of ['https://elsewhere.example', app.origin.replace('127.0.0.1', 'localhost'), 'null', null]) {
      assert.equal((await mine.visitor.submit(page, form.typed, { origin })).sent, 403, `${form.what}, refused from ${origin}`);
    }
  }
  assert.deepEqual(await everything(mine.householdId), before);
});

test('T58: after a refused save of each of the five forms, neither the address nor the cookies hold what was typed (R92)', async () => {
  const mine = await household('fifty-eight');
  const before = await everything(mine.householdId);
  for (const form of formsOf(mine)) {
    const reply = await rawSubmit(mine.visitor, await open(mine.visitor, form.path), form.wrong);
    assert.equal(reply.status, 200, `${form.what}: the form is shown again, at its own address`);
    assert.equal(reply.headers.get('location'), null, `${form.what}: the browser is sent nowhere`);
    const html = await reply.text();
    assert.ok(Object.keys(messagesOf(html)).length >= 1, `${form.what}: the save was refused`);
    assert.deepEqual(Object.fromEntries(Object.keys(form.wrong).map((name) => [name, typedOf(html)[name]])), form.wrong, `${form.what}: what was typed is still there (R89)`);
    const kept = [reply.url, ...reply.headers.getSetCookie(), mine.visitor.cookieHeader()].join(' ');
    for (const value of Object.values(form.wrong)) assert.ok(!kept.includes(value) && !kept.includes(encodeURIComponent(value)), `${form.what}: "${value}" is in no address and no cookie`);
    assert.equal(new URL(reply.url).pathname + new URL(reply.url).search, form.path, `${form.what}: the address carries nothing`);
    for (const link of html.match(/\bhref="[^"]*"/g) ?? []) assert.ok(!Object.values(form.wrong).some((value) => decode(link).includes(value)), `${form.what}: no link holds what was typed`);
  }
  assert.deepEqual(await everything(mine.householdId), before, 'and nothing was saved');
});

test('T63: a signed-in person cannot save to a household they do not belong to, through any of the five forms (access rules)', async () => {
  const mine = await household('sixty-three.mine');
  const theirs = await household('sixty-three.theirs');
  const before = await everything(theirs.householdId);
  // Their own forms, sent with the other household, its saving and its goal named in every way a form could.
  for (const form of formsOf(mine)) {
    for (const extra of [{ household: theirs.householdId }, { householdId: theirs.householdId }, { household_id: theirs.householdId }, { item: theirs.savingId }, { item: theirs.goalId }, { saving: theirs.savingId }, { goal: theirs.goalId }]) {
      await mine.visitor.submit(await mine.visitor.open(form.path), form.typed, { extra });
    }
  }
  // The other household's own addresses, sent to directly.
  for (const path of [balanceOf(theirs.savingId), editSavingOf(theirs.savingId), editGoalOf(theirs.goalId)]) {
    const sent = await mine.visitor.post(path, { name: 'Test Saving Taken', amount: '5', date: day(-1), target: '5', item: path.split('/')[2] });
    assert.notEqual(sent.status, 200, `${path}: a save sent to another household's address is not taken`);
  }
  assert.deepEqual(await everything(theirs.householdId), before, 'nothing is saved to the other household, and nothing is recorded for it');
  assert.equal(await dismissedOf(theirs.householdId, theirs.personId), null);
  assert.ok((await linksOf(mine.householdId)).every((link) => link.goal_id !== theirs.goalId && link.saving_id !== theirs.savingId));
});

test('T64: a member of one household is shown nothing of another household\'s savings and goals (access rules)', async () => {
  const mine = await household('sixty-four.mine');
  await household('sixty-four.theirs', { saving: 'Test Saving Theirs', amount: '777.77', goalName: 'Test Goal Theirs', target: '8888.88' });
  for (const path of ['/', ADD_SAVING, balanceOf(mine.savingId), editSavingOf(mine.savingId), ADD_GOAL, editGoalOf(mine.goalId)]) {
    const page = await open(mine.visitor, path);
    assert.ok(!/Test (Saving|Goal) Theirs|777\.77|8,?888\.88/.test(page.html), `${path} shows nothing of the other household`);
  }
});

test('T62: a saving and a goal named with angle brackets show as typed on Home and on each form, and no element is made from them (R97)', async () => {
  const mine = await household('sixty-two', { goal: false });
  const savingName = '<b>Test</b> <img src=x onerror=alert(1)> & "Saving"';
  const goalName = '<i>Test</i> <script>alert(2)</script> & "Goal"';
  assert.equal((await save(mine.visitor, ADD_SAVING, { name: savingName, amount: '5', date: day(-1) })).path, '/');
  const [, added] = await savingsOf(mine.householdId);
  assert.equal(added.name, savingName, 'stored exactly as typed');
  assert.equal((await save(mine.visitor, ADD_GOAL, { name: goalName, target: '50', date: day(30), saving: [added.id] })).path, '/');
  const [goal] = await goalsOf(mine.householdId);
  assert.equal(goal.name, goalName);
  const pages = {};
  for (const path of ['/', ADD_SAVING, balanceOf(added.id), editSavingOf(added.id), ADD_GOAL, editGoalOf(goal.id)]) pages[path] = await open(mine.visitor, path);
  for (const [path, page] of Object.entries(pages)) {
    assert.doesNotMatch(page.html, /<b>Test<\/b>|<img src=x|<i>Test<\/i>|<script>alert\(2\)/, `${path} holds no element made from a name`);
    assert.ok(page.html.includes('&lt;b&gt;Test&lt;/b&gt;') || page.html.includes('&lt;i&gt;Test&lt;/i&gt;'), `${path} shows a name as plain text`);
  }
  const read = homeOf(pages['/'].html);
  assert.equal(read.savings.rows[1].name, savingName);
  assert.equal(read.savings.rows[1].line.endsWith(`Counts toward ${goalName}.`), true);
  assert.equal(read.goals.rows[0].name, goalName);
  assert.equal(read.savings.rows[1].buttons[0].read, `Update balance: ${savingName}`);
  assert.equal(cardOf(pages[ADD_SAVING].html).fields[3].options[1].text, goalName, 'the list of goals');
  assert.equal(cardOf(pages[balanceOf(added.id)].html).trail, `Home / Savings / ${savingName}`);
  assert.deepEqual([cardOf(pages[editSavingOf(added.id)].html).trail, typedOf(pages[editSavingOf(added.id)].html).name], [`Home / Savings / ${savingName}`, savingName]);
  assert.equal(cardOf(pages[ADD_GOAL].html).fields[3].picks[1].name, savingName, 'the list of savings to tick');
  assert.deepEqual([cardOf(pages[editGoalOf(goal.id)].html).trail, typedOf(pages[editGoalOf(goal.id)].html).name], [`Home / Goals / ${goalName}`, goalName]);
});

// Add a saving.

test('T34: "Add a saving" shows its trail, heading, four labels, help lines and "$", with the typed fields empty and "No goal yet" picked (R55, R56, R57, R58, R59)', async () => {
  const mine = await household('thirty-four', { goalName: 'Test Goal M' });
  const second = await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal A' });
  const page = await open(mine.visitor, ADD_SAVING);
  const card = cardOf(page.html);
  assert.deepEqual([card.trail, card.heading], ['Home / Savings / Add a saving', 'Add a saving']);
  assert.deepEqual(card.fields.map((f) => [f.label, f.name, f.type, f.help]), [
    ['Name of the saving', 'name', 'text', SAVING_HELP[0]],
    ['Amount', 'amount', 'text', SAVING_HELP[1]],
    ['Date the amount was true', 'date', 'date', SAVING_HELP[2]],
    ['Counts toward', 'goal', 'list', SAVING_HELP[3]],
  ]);
  assert.deepEqual(card.fields.map((f) => f.sign), [false, true, false, false], 'a "$" sits in front of the amount');
  assert.deepEqual(card.fields.slice(0, 3).map((f) => f.value), ['', '', ''], 'the three typed fields are empty');
  for (const field of card.fields) assert.deepEqual([field.labelFor, field.described], [field.id, field.helpId], `"${field.label}" is tied to its label and its help line`);
  assert.deepEqual(card.fields[3].options, [{ value: '', text: 'No goal yet', picked: true }, { value: mine.goalId, text: 'Test Goal M', picked: false }, { value: second, text: 'Test Goal A', picked: false }], '"No goal yet", which is picked, then both goals in Home\'s order');
  assert.deepEqual(card.buttons, [{ text: 'Save saving', tag: 'button', href: undefined, filled: true }, { text: 'Cancel', tag: 'a', href: '/', filled: false }], 'one filled button, which is the save button and comes first (R106)');
  assert.equal(navOf(page.html).find((item) => item.inView)?.name, 'Home');
  // With no goal, the list holds "No goal yet" only.
  const none = await household('thirty-four.none', { goal: false });
  assert.deepEqual(cardOf((await open(none.visitor, ADD_SAVING)).html).fields[3].options, [{ value: '', text: 'No goal yet', picked: true }]);
});

test('T35: "Save saving" saves a second saving with one balance and its goal in one step, and Home lists it (R61)', async () => {
  const mine = await household('thirty-five');
  const saved = await save(mine.visitor, ADD_SAVING, { name: '  Test Saving Added  ', amount: '1,250.5', date: day(-2), goal: mine.goalId });
  assert.equal(saved.path, '/', 'Home opens');
  const savings = await savingsOf(mine.householdId);
  assert.deepEqual(savings.map((s) => s.name), ['Test Saving', 'Test Saving Added']);
  const added = savings[1].id;
  assert.deepEqual((await balancesOf(mine.householdId)).filter((b) => b.saving_id === added).map((b) => [b.amount, b.true_on, b.entered_by]), [['1250.50', day(-2), mine.personId]], 'one balance, an exact decimal with two places (R98)');
  assert.deepEqual(await linksOf(mine.householdId), [{ goal_id: mine.goalId, saving_id: mine.savingId }, { goal_id: mine.goalId, saving_id: added }].sort((a, b) => (a.saving_id < b.saving_id ? -1 : 1)));
  const read = homeOf(saved.html);
  assert.deepEqual(read.savings.rows.map((r) => [r.name, r.amount, r.line]), [
    ['Test Saving', '$100.00', `Updated ${shown(day(-1))} by ${mine.who.name}. Counts toward Test Goal.`],
    ['Test Saving Added', '$1,250.50', `Updated ${shown(day(-2))} by ${mine.who.name}. Counts toward Test Goal.`],
  ]);
  assert.deepEqual(read.tiles[0], ['Total saved', '$1,350.50', 'across 2 savings']);
  // With "No goal yet" left picked, the saving counts toward none.
  await save(mine.visitor, ADD_SAVING, { name: 'Test Saving Free', amount: '0', date: day(0) });
  assert.equal((await linksOf(mine.householdId)).length, 2);
  assert.equal((await home(mine.visitor)).savings.rows[2].line, `Updated ${shown(day(0))} by ${mine.who.name}. Counts toward no goal yet.`);
});

test('T36: "Add a saving" refuses each wrong field with the message step 2 gives, and nothing is saved (R60)', async () => {
  const mine = await household('thirty-six');
  const before = await everything(mine.householdId);
  const good = { name: 'Test Saving Added', amount: '5', date: day(-1) };
  const refused = [
    [{ name: '' }, { name: MESSAGES.savingName }],
    [{ name: '   ' }, { name: MESSAGES.savingName }],
    [{ name: 'x'.repeat(61) }, { name: MESSAGES.long }],
    [{ amount: '' }, { amount: MESSAGES.amount }],
    [{ amount: 'twelve' }, { amount: MESSAGES.amount }],
    [{ amount: '-5' }, { amount: MESSAGES.amount }],
    [{ amount: '1.999' }, { amount: MESSAGES.amount }],
    [{ amount: '1000000000' }, { amount: MESSAGES.amountBig }],
    [{ date: '' }, { date: MESSAGES.date }],
    [{ date: '2026-02-30' }, { date: MESSAGES.date }],
    [{ date: day(2) }, { date: MESSAGES.dateRange }],
    [{ date: '1899-12-31' }, { date: MESSAGES.dateRange }],
  ];
  for (const [wrong, messages] of refused) {
    const shownAgain = await save(mine.visitor, ADD_SAVING, { ...good, ...wrong, goal: mine.goalId });
    assert.equal(shownAgain.path, ADD_SAVING, JSON.stringify(wrong));
    assert.deepEqual(messagesOf(shownAgain.html), messages, JSON.stringify(wrong));
    assert.equal(typedOf(shownAgain.html).goal, mine.goalId, 'the goal picked is still picked');
  }
  assert.deepEqual(await everything(mine.householdId), before, 'nothing is saved');
  // A goal that is not the household's saves nothing, and the form shows again.
  const stray = await mine.visitor.submit(await open(mine.visitor, ADD_SAVING), { ...good, goal: randomUUID() });
  assert.equal(stray.path, ADD_SAVING);
  assert.deepEqual(await everything(mine.householdId), before);
});

test('T37: a second saving may have the name of the first, and Home lists both (R62)', async () => {
  const mine = await household('thirty-seven');
  await save(mine.visitor, ADD_SAVING, { name: 'Test Saving', amount: '20', date: day(-1) });
  assert.deepEqual((await savingsOf(mine.householdId)).map((s) => s.name), ['Test Saving', 'Test Saving']);
  const { rows } = (await home(mine.visitor)).savings;
  assert.deepEqual(rows.map((r) => [r.name, r.amount]), [['Test Saving', '$100.00'], ['Test Saving', '$20.00']]);
  assert.notEqual(rows[0].buttons[0].read, rows[1].buttons[0].read, 'and their buttons do not read the same (R47)');
});

test('T54: with all three typed fields wrong, three messages show at once, each beside its field with an icon, and what was typed is still there (R89)', async () => {
  const mine = await household('fifty-four');
  const typed = { name: '   ', amount: '12 dollars', date: '' };
  const page = await save(mine.visitor, ADD_SAVING, typed);
  const card = cardOf(page.html);
  assert.deepEqual(card.fields.slice(0, 3).map((f) => [f.name, f.message, f.value]), [['name', MESSAGES.savingName, '   '], ['amount', MESSAGES.amount, '12 dollars'], ['date', MESSAGES.date, '']]);
  for (const field of card.fields.slice(0, 3)) {
    assert.ok(field.refused, `"${field.label}" is marked, with a thicker edge`);
    assert.ok(field.messageIcon, `the message of "${field.label}" has an icon`);
    assert.equal(field.help, '', `the message takes the help line's place under "${field.label}"`);
    assert.equal(field.described, field.messageId, 'assistive technology is told which message belongs to the field');
  }
  assert.deepEqual([card.fields[3].message, card.fields[3].help], ['', SAVING_HELP[3]]);
});

// Update the balance.

test('T38: "Update balance" opens a form whose trail ends with the saving\'s name, with its heading, two empty fields, the "$" and both help lines (R63, R64, R65)', async () => {
  const mine = await household('thirty-eight');
  const [button] = (await home(mine.visitor)).savings.rows[0].buttons;
  const page = await open(mine.visitor, button.href);
  const card = cardOf(page.html);
  assert.deepEqual([card.trail, card.heading], ['Home / Savings / Test Saving', 'Update the balance']);
  assert.deepEqual(card.fields.map((f) => [f.label, f.name, f.type, f.value, f.sign, f.help]), [
    ['Amount', 'amount', 'text', '', true, BALANCE_HELP[0]],
    ['Date the amount was true', 'date', 'date', '', false, BALANCE_HELP[1]],
  ], 'two fields, both empty on opening');
  for (const field of card.fields) assert.deepEqual([field.labelFor, field.described], [field.id, field.helpId]);
  assert.deepEqual(card.buttons, [{ text: 'Save balance', tag: 'button', href: undefined, filled: true }, { text: 'Cancel', tag: 'a', href: '/', filled: false }]);
  assert.ok(!page.text.includes('$100.00') && !page.html.includes('value="100'), 'the current amount is not filled in');
});

test('T39: a new amount with a later date is a second balance, the first is unaltered, and Home shows the new amount and date (R67)', async () => {
  const mine = await household('thirty-nine', { on: day(-5) });
  const [first] = await balancesOf(mine.householdId);
  const saved = await save(mine.visitor, balanceOf(mine.savingId), { amount: '250.5', date: day(-1) });
  assert.equal(saved.path, '/', 'Home opens');
  const balances = await balancesOf(mine.householdId);
  assert.equal(balances.length, 2);
  assert.deepEqual(balances[0], first, 'the first balance is unaltered');
  assert.deepEqual([balances[1].amount, balances[1].true_on, balances[1].entered_by], ['250.50', day(-1), mine.personId]);
  const [row] = homeOf(saved.html).savings.rows;
  assert.deepEqual([row.amount, row.line], ['$250.50', `Updated ${shown(day(-1))} by ${mine.who.name}. Counts toward Test Goal.`]);
});

test('T40: the balance form refuses an empty amount, -5, 1.999, no date and a date two days ahead, and stores 1,250.50 as 1250.50 (R66, R98)', async () => {
  const mine = await household('forty');
  const path = balanceOf(mine.savingId);
  const refused = [
    [{ amount: '', date: day(-1) }, { amount: MESSAGES.amount }],
    [{ amount: '-5', date: day(-1) }, { amount: MESSAGES.amount }],
    [{ amount: '1.999', date: day(-1) }, { amount: MESSAGES.amount }],
    [{ amount: '5', date: '' }, { date: MESSAGES.date }],
    [{ amount: '5', date: day(2) }, { date: MESSAGES.dateRange }],
    [{ amount: '1000000000', date: '2026-02-30' }, { amount: MESSAGES.amountBig, date: MESSAGES.date }],
  ];
  for (const [typed, messages] of refused) {
    const shownAgain = await save(mine.visitor, path, typed);
    assert.equal(shownAgain.path, path, JSON.stringify(typed));
    assert.deepEqual(messagesOf(shownAgain.html), messages, JSON.stringify(typed));
    assert.deepEqual(typedOf(shownAgain.html), typed, 'what was typed is still there');
    assert.equal(cardOf(shownAgain.html).trail, 'Home / Savings / Test Saving');
  }
  assert.equal((await balancesOf(mine.householdId)).length, 1, 'nothing was added');
  assert.equal((await save(mine.visitor, path, { amount: '1,250.50', date: day(0) })).path, '/');
  assert.deepEqual((await balancesOf(mine.householdId)).map((b) => b.amount), ['100.00', '1250.50']);
});

test('T41: a save with the amount and the date of the current amount adds no balance, and Home opens (R68)', async () => {
  const mine = await household('forty-one', { amount: '100', on: day(-3) });
  const saved = await save(mine.visitor, balanceOf(mine.savingId), { amount: '100.00', date: day(-3) });
  assert.equal(saved.path, '/');
  assert.equal((await balancesOf(mine.householdId)).length, 1, 'the saving still has one balance');
});

test('T42: an amount dated before the current amount is kept, and Home shows the same amount and date as before (R69)', async () => {
  const mine = await household('forty-two', { amount: '100', on: day(-3) });
  const before = (await home(mine.visitor)).savings.rows[0];
  const saved = await save(mine.visitor, balanceOf(mine.savingId), { amount: '40', date: day(-9) });
  assert.equal(saved.path, '/');
  assert.deepEqual((await balancesOf(mine.householdId)).map((b) => [b.amount, b.true_on]), [['100.00', day(-3)], ['40.00', day(-9)]], 'the saving has two balances');
  assert.deepEqual(homeOf(saved.html).savings.rows[0], before);
});

// Edit the saving.

test('T43: "Edit saving" opens a form whose trail ends with the saving\'s name, holding the name and its goal, with both help lines and no amount or date (R70, R71, R72, R73)', async () => {
  const mine = await household('forty-three', { goalName: 'Test Goal M' });
  const second = await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal A' });
  const [, button] = (await home(mine.visitor)).savings.rows[0].buttons;
  const page = await open(mine.visitor, button.href);
  const card = cardOf(page.html);
  assert.deepEqual([card.trail, card.heading], ['Home / Savings / Test Saving', 'Edit the saving']);
  assert.deepEqual(card.fields.map((f) => [f.label, f.name, f.type, f.value, f.help]), [
    ['Name of the saving', 'name', 'text', 'Test Saving', EDIT_SAVING_HELP[0]],
    ['Counts toward', 'goal', 'list', mine.goalId, EDIT_SAVING_HELP[1]],
  ], 'two fields: the saved name, and the list set to the saving\'s goal');
  assert.deepEqual(card.fields[1].options, [{ value: '', text: 'No goal yet', picked: false }, { value: mine.goalId, text: 'Test Goal M', picked: true }, { value: second, text: 'Test Goal A', picked: false }]);
  assert.doesNotMatch(mainOf(page.html), /name="amount"|name="date"|type="date"|class="money"/, 'no amount and no date');
  assert.deepEqual(card.buttons, [{ text: 'Save changes', tag: 'button', href: undefined, filled: true }, { text: 'Cancel', tag: 'a', href: '/', filled: false }]);
  // A saving that counts toward no goal opens with "No goal yet" picked.
  const free = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Free' });
  assert.deepEqual(typedOf((await open(mine.visitor, editSavingOf(free))).html), { name: 'Test Saving Free', goal: '' });
});

test('T44: "Edit the saving" refuses an empty name and one of 61 characters, then renames the saving, keeps every balance, and opens Home (R74, R75)', async () => {
  const mine = await household('forty-four');
  await saves.addBalance(app, mine.personId, mine.householdId, mine.savingId, '120', day(0));
  const before = await everything(mine.householdId);
  const path = editSavingOf(mine.savingId);
  for (const [name, message] of [['', MESSAGES.savingName], ['   ', MESSAGES.savingName], ['x'.repeat(61), MESSAGES.long]]) {
    const shownAgain = await save(mine.visitor, path, { name });
    assert.equal(shownAgain.path, path);
    assert.deepEqual(messagesOf(shownAgain.html), { name: message });
    assert.deepEqual(typedOf(shownAgain.html), { name, goal: mine.goalId }, 'what was typed is still there, and the goal is still picked');
    assert.equal(cardOf(shownAgain.html).trail, 'Home / Savings / Test Saving', 'the trail keeps the saved name');
  }
  assert.deepEqual(await everything(mine.householdId), before, 'the refused saves change nothing');
  const saved = await save(mine.visitor, path, { name: '  Test Saving Renamed  ' });
  assert.equal(saved.path, '/', 'Home opens');
  assert.deepEqual(await savingsOf(mine.householdId), [{ id: mine.savingId, name: 'Test Saving Renamed' }]);
  assert.deepEqual(await balancesOf(mine.householdId), before.balances, 'every balance is kept');
  assert.deepEqual(await linksOf(mine.householdId), before.links, 'and it still counts toward its goal');
  assert.deepEqual(homeOf(saved.html).savings.rows.map((r) => [r.name, r.amount]), [['Test Saving Renamed', '$120.00']]);
});

test('T45: a saving is moved to a second goal, then to "No goal yet", and both goals\' rows on Home change each time (R76)', async () => {
  const mine = await household('forty-five');
  const second = await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Two', target: '200', on: day(60) });
  const path = editSavingOf(mine.savingId);
  const lines = async () => (await home(mine.visitor)).goals.rows.map((r) => r.line.replace(/, by [^.]*\./, ''));
  assert.deepEqual(await lines(), ['$100.00 saved of $500.00 $400.00 still needed.', '$0.00 saved of $200.00 $200.00 still needed.']);
  assert.equal((await save(mine.visitor, path, { name: 'Test Saving', goal: second })).path, '/');
  assert.deepEqual(await linksOf(mine.householdId), [{ goal_id: second, saving_id: mine.savingId }], 'it counts toward the second goal only');
  assert.deepEqual(await lines(), ['$0.00 saved of $500.00 $500.00 still needed.', '$100.00 saved of $200.00 $100.00 still needed.']);
  assert.equal((await home(mine.visitor)).savings.rows[0].line.endsWith('Counts toward Test Goal Two.'), true);
  assert.equal(typedOf((await open(mine.visitor, path)).html).goal, second, 'the form now opens set to the second goal');
  assert.equal((await save(mine.visitor, path, { name: 'Test Saving', goal: '' })).path, '/');
  assert.deepEqual(await linksOf(mine.householdId), [], 'then toward none');
  assert.deepEqual(await lines(), ['$0.00 saved of $500.00 $500.00 still needed.', '$0.00 saved of $200.00 $200.00 still needed.']);
  assert.equal((await home(mine.visitor)).savings.rows[0].line.endsWith('Counts toward no goal yet.'), true);
  // A goal that is not the household's moves nothing.
  const before = await everything(mine.householdId);
  await mine.visitor.submit(await open(mine.visitor, path), { name: 'Test Saving Lost', goal: randomUUID() });
  assert.deepEqual(await everything(mine.householdId), before);
});

// Add a goal.

test('T46: "Add a goal" shows its trail, heading, four fields and help lines, empty and unticked, with both savings in Home\'s order and two buttons only (R77, R78, R79, R82)', async () => {
  const mine = await household('forty-six', { goal: false, saving: 'Test Saving M' });
  const second = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving A' });
  const page = await open(mine.visitor, ADD_GOAL);
  const card = cardOf(page.html);
  assert.deepEqual([card.trail, card.heading], ['Home / Goals / Add a goal', 'Add a goal']);
  assert.deepEqual(card.fields.map((f) => [f.label, f.help]), [['Name of the goal', GOAL_HELP[0]], ['Target amount', GOAL_HELP[1]], ['Target date', GOAL_HELP[2]], ['Savings that count toward this goal', GOAL_HELP[3]]]);
  assert.deepEqual(card.fields.slice(0, 3).map((f) => [f.name, f.type, f.value, f.sign]), [['name', 'text', '', false], ['target', 'text', '', true], ['date', 'date', '', false]], 'the typed fields are empty');
  assert.deepEqual(card.fields[3].picks, [
    { name: 'Test Saving M', value: mine.savingId, box: true, ticked: false, off: false, why: '' },
    { name: 'Test Saving A', value: second, box: true, ticked: false, off: false, why: '' },
  ], 'each saving by name, in the order Home uses, and no box is ticked');
  assert.deepEqual(card.buttons, [{ text: 'Save goal', tag: 'button', href: undefined, filled: true }, { text: 'Cancel', tag: 'a', href: '/', filled: false }], '"Save goal" and "Cancel" only');
  assert.ok(!page.text.includes('Skip for now'), 'no "Skip for now"');
  assert.equal(navOf(page.html).find((item) => item.inView)?.name, 'Home');
});

test('T47: a saving that counts toward another goal cannot be ticked on "Add a goal", and shows why (R80)', async () => {
  const mine = await household('forty-seven');
  const free = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Free' });
  const page = await open(mine.visitor, ADD_GOAL);
  assert.deepEqual(cardOf(page.html).fields[3].picks, [
    { name: 'Test Saving', value: mine.savingId, box: true, ticked: false, off: true, why: TAKEN },
    { name: 'Test Saving Free', value: free, box: true, ticked: false, off: false, why: '' },
  ]);
  // A person who edits the page and ticks it all the same saves nothing: the database refuses the second goal.
  const before = await everything(mine.householdId);
  const sent = await mine.visitor.submit(page, { name: 'Test Goal Two', target: '200', date: day(60) }, { extra: { saving: mine.savingId } });
  assert.equal(sent.path, ADD_GOAL, 'the form shows again');
  assert.deepEqual(await everything(mine.householdId), before, 'and no goal was saved');
});

test('T48: one goal is saved with a saving ticked and another with none, and Home shows both (R83)', async () => {
  const mine = await household('forty-eight', { goal: false });
  const saved = await save(mine.visitor, ADD_GOAL, { name: '  Test Goal One  ', target: '1,500', date: day(40), saving: [mine.savingId] });
  assert.equal(saved.path, '/', 'Home opens');
  assert.equal((await save(mine.visitor, ADD_GOAL, { name: 'Test Goal None', target: '200.5', date: day(41) })).path, '/');
  const goals = await goalsOf(mine.householdId);
  assert.deepEqual(goals.map((g) => [g.name, g.target_amount, g.target_date]), [['Test Goal One', '1500.00', day(40)], ['Test Goal None', '200.50', day(41)]]);
  assert.deepEqual(await linksOf(mine.householdId), [{ goal_id: goals[0].id, saving_id: mine.savingId }], 'the first with its saving, the second with none');
  const read = await home(mine.visitor);
  assert.deepEqual(read.goals.rows.map((r) => [r.name, r.line]), [
    ['Test Goal One', `$100.00 saved of $1,500.00, by ${shown(day(40))}. $1,400.00 still needed.`],
    ['Test Goal None', `$0.00 saved of $200.50, by ${shown(day(41))}. $200.50 still needed.`],
  ]);
  assert.equal(read.savings.rows[0].line.endsWith('Counts toward Test Goal One.'), true);
});

test('T8: a household that skipped the goal adds one, and the line then reads that Savings and Goals are switched on (R9)', async () => {
  const mine = await household('eight', { goal: false });
  assert.equal((await home(mine.visitor)).line.text, LINE_NO_GOAL);
  const saved = await save(mine.visitor, ADD_GOAL, { name: 'Test Goal', target: '500', date: day(30) });
  assert.equal(homeOf(saved.html).line.text, LINE_WITH_GOAL);
  assert.deepEqual(homeOf(saved.html).tiles[1], ['Still needed for goals', '$500.00', 'across 1 goal']);
});

test('T49: "Add a goal" refuses an empty name, an empty target, a target of zero, no date and today\'s date, each with the message step 3 gives (R81)', async () => {
  const mine = await household('forty-nine', { goal: false });
  const good = { name: 'Test Goal', target: '500', date: day(30) };
  const refused = [
    [{ name: '' }, { name: MESSAGES.goalName }],
    [{ name: 'x'.repeat(61) }, { name: MESSAGES.long }],
    [{ target: '' }, { target: MESSAGES.target }],
    [{ target: 'lots' }, { target: MESSAGES.target }],
    [{ target: '0' }, { target: MESSAGES.targetZero }],
    [{ target: '1000000000' }, { target: MESSAGES.amountBig }],
    [{ date: '' }, { date: MESSAGES.targetDate }],
    [{ date: day(0) }, { date: MESSAGES.after }],
    [{ date: day(-1) }, { date: MESSAGES.after }],
    [{ name: ' ', target: '-1', date: '' }, { name: MESSAGES.goalName, target: MESSAGES.target, date: MESSAGES.targetDate }],
  ];
  for (const [wrong, messages] of refused) {
    const typed = { ...good, ...wrong };
    const shownAgain = await save(mine.visitor, ADD_GOAL, { ...typed, saving: [mine.savingId] });
    assert.equal(shownAgain.path, ADD_GOAL, JSON.stringify(wrong));
    assert.deepEqual(messagesOf(shownAgain.html), messages, JSON.stringify(wrong));
    assert.deepEqual(typedOf(shownAgain.html), typed, 'what was typed is still there');
    assert.equal(cardOf(shownAgain.html).fields[3].picks[0].ticked, true, 'and the ticked box is still ticked');
  }
  assert.deepEqual(await goalsOf(mine.householdId), [], 'no goal was saved');
  assert.deepEqual(await linksOf(mine.householdId), []);
});

test('T53: two members tick the one free saving for two goals, and the second save stores nothing and marks the saving (R88)', async () => {
  const first = await household('fifty-three', { goal: false });
  const second = await joiner('fifty-three.second', first.householdId);
  // Both open the form while the saving is free.
  const pages = [await open(first.visitor, ADD_GOAL), await open(second.visitor, ADD_GOAL)];
  for (const page of pages) assert.equal(cardOf(page.html).fields[3].picks[0].off, false);
  assert.equal((await first.visitor.submit(pages[0], { name: 'Test Goal First', target: '300', date: day(30), saving: [first.savingId] })).path, '/');
  const before = await everything(first.householdId);
  const late = await second.visitor.submit(pages[1], { name: 'Test Goal Second', target: '400', date: day(31), saving: [first.savingId] });
  assert.equal(late.path, ADD_GOAL, 'the form shows again');
  assert.deepEqual(await everything(first.householdId), before, 'nothing of the second save is stored');
  const card = cardOf(late.html);
  assert.deepEqual(card.fields[3].picks, [{ name: 'Test Saving', value: first.savingId, box: true, ticked: false, off: true, why: TAKEN }], 'with the saving marked as counting toward another goal');
  assert.deepEqual(typedOf(late.html), { name: 'Test Goal Second', target: '400', date: day(31) }, 'and what was typed is still there');
  // Saved again as it now shows, the second goal exists with no saving.
  assert.equal((await second.visitor.submit(late, { name: 'Test Goal Second', target: '400', date: day(31) })).path, '/');
  assert.deepEqual((await goalsOf(first.householdId)).map((g) => g.name), ['Test Goal First', 'Test Goal Second']);
  assert.equal((await linksOf(first.householdId)).length, 1);
});

// Edit the goal.

test('T50: "Edit goal" opens a form whose trail ends with the goal\'s name, holding its saved values, with only its own saving ticked (R84, R85)', async () => {
  const mine = await household('fifty', { target: '1250.5' });
  const free = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Free' });
  const other = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Other' });
  await saves.addGoal(app, mine.personId, mine.householdId, { name: 'Test Goal Two', savings: [other] });
  const [button] = (await home(mine.visitor)).goals.rows[0].buttons;
  const page = await open(mine.visitor, button.href);
  const card = cardOf(page.html);
  assert.deepEqual([card.trail, card.heading], ['Home / Goals / Test Goal', 'Edit the goal']);
  assert.deepEqual(card.fields.map((f) => [f.label, f.help]), [['Name of the goal', GOAL_HELP[0]], ['Target amount', GOAL_HELP[1]], ['Target date', GOAL_HELP[2]], ['Savings that count toward this goal', GOAL_HELP[3]]]);
  assert.deepEqual(typedOf(page.html), { name: 'Test Goal', target: '1250.50', date: day(30) }, 'the saved name, target amount and target date');
  assert.deepEqual(card.fields[3].picks, [
    { name: 'Test Saving', value: mine.savingId, box: true, ticked: true, off: false, why: '' },
    { name: 'Test Saving Free', value: free, box: true, ticked: false, off: false, why: '' },
    { name: 'Test Saving Other', value: other, box: true, ticked: false, off: true, why: TAKEN },
  ], 'only its own saving is ticked, and one that counts toward another goal cannot be');
  assert.deepEqual(card.buttons, [{ text: 'Save changes', tag: 'button', href: undefined, filled: true }, { text: 'Cancel', tag: 'a', href: '/', filled: false }]);
  assert.ok(!page.text.includes('Skip for now'));
});

test('T51: every typed field is changed, the first saving unticked and the second ticked, and Home opens (R86)', async () => {
  const mine = await household('fifty-one');
  const second = await saves.addSaving(app, mine.personId, mine.householdId, { name: 'Test Saving Two', amount: '50' });
  const saved = await save(mine.visitor, editGoalOf(mine.goalId), { name: 'Test Goal Changed', target: '750.5', date: day(90), saving: [second] });
  assert.equal(saved.path, '/', 'Home opens');
  assert.deepEqual(await goalsOf(mine.householdId), [{ id: mine.goalId, name: 'Test Goal Changed', target_amount: '750.50', target_date: day(90) }], 'the goal holds the new values');
  assert.deepEqual(await linksOf(mine.householdId), [{ goal_id: mine.goalId, saving_id: second }], 'only the second saving counts toward it');
  const read = homeOf(saved.html);
  assert.deepEqual(read.goals.rows.map((r) => [r.name, r.line]), [['Test Goal Changed', `$50.00 saved of $750.50, by ${shown(day(90))}. $700.50 still needed.`]]);
  assert.deepEqual(read.savings.rows.map((r) => r.line.split('. ')[1]), ['Counts toward no goal yet.', 'Counts toward Test Goal Changed.']);
  // Saved with every box as it shows, nothing moves.
  await save(mine.visitor, editGoalOf(mine.goalId), { name: 'Test Goal Changed' });
  assert.deepEqual(await linksOf(mine.householdId), [{ goal_id: mine.goalId, saving_id: second }]);
});

test('T52: a goal whose date has passed is renamed with its date unchanged, and a change of that date to today is refused (R87)', async () => {
  const mine = await household('fifty-two');
  await app.rows('update goals set target_date = $2 where id = $1', [mine.goalId, day(-10)]);
  const path = editGoalOf(mine.goalId);
  assert.equal(typedOf((await open(mine.visitor, path)).html).date, day(-10));
  assert.equal((await save(mine.visitor, path, { name: 'Test Goal Renamed' })).path, '/', 'the first save works');
  assert.deepEqual((await goalsOf(mine.householdId)).map((g) => [g.name, g.target_date]), [['Test Goal Renamed', day(-10)]]);
  const refused = await save(mine.visitor, path, { name: 'Test Goal Renamed', date: day(0) });
  assert.equal(refused.path, path);
  assert.deepEqual(messagesOf(refused.html), { date: MESSAGES.after });
  assert.equal(typedOf(refused.html).date, day(0), 'what was typed is still there');
  assert.equal((await goalsOf(mine.householdId))[0].target_date, day(-10));
  // The other checks are those of "Add a goal".
  for (const [wrong, messages] of [[{ name: '' }, { name: MESSAGES.goalName }], [{ target: '' }, { target: MESSAGES.target }], [{ target: '0' }, { target: MESSAGES.targetZero }], [{ date: '' }, { date: MESSAGES.targetDate }], [{ date: day(-9) }, { date: MESSAGES.after }]]) {
    assert.deepEqual(messagesOf((await save(mine.visitor, path, wrong)).html), messages, JSON.stringify(wrong));
  }
  assert.deepEqual((await goalsOf(mine.householdId)).map((g) => [g.name, g.target_amount, g.target_date]), [['Test Goal Renamed', '500.00', day(-10)]]);
  assert.equal((await save(mine.visitor, path, { date: day(1) })).path, '/', 'a date after today is saved');
});

test('T53: on "Edit the goal", a ticked saving that came to count toward another goal saves nothing, and the form marks it (R88)', async () => {
  const first = await household('fifty-three.edit', { ticked: false });
  const second = await joiner('fifty-three.edit.second', first.householdId);
  const page = await open(second.visitor, editGoalOf(first.goalId));
  assert.equal(cardOf(page.html).fields[3].picks[0].off, false);
  // Meanwhile the first member adds a goal with that saving ticked.
  assert.equal((await save(first.visitor, ADD_GOAL, { name: 'Test Goal Other', target: '300', date: day(30), saving: [first.savingId] })).path, '/');
  const before = await everything(first.householdId);
  const late = await second.visitor.submit(page, { name: 'Test Goal Lost', target: '1', date: day(31), saving: [first.savingId] });
  assert.equal(late.path, editGoalOf(first.goalId), 'the form shows again');
  assert.deepEqual(await everything(first.householdId), before, 'nothing is saved: not the name, the target or the date either');
  assert.deepEqual(cardOf(late.html).fields[3].picks, [{ name: 'Test Saving', value: first.savingId, box: true, ticked: false, off: true, why: TAKEN }]);
  assert.deepEqual(typedOf(late.html), { name: 'Test Goal Lost', target: '1', date: day(31) });
});

// Every save.

test('T59: one member adds a saving, the other updates its balance, each renames it, and each balance names who entered it and when (R93, R94)', async () => {
  const first = await household('fifty-nine', { goal: false });
  const second = await joiner('fifty-nine.second', first.householdId);
  const started = new Date(Date.now() - 1000);
  assert.equal((await save(first.visitor, ADD_SAVING, { name: 'Test Saving Shared', amount: '10', date: day(-3) })).path, '/');
  const [, added] = await savingsOf(first.householdId);
  assert.equal((await save(second.visitor, balanceOf(added.id), { amount: '20', date: day(-2) })).path, '/');
  assert.equal((await save(first.visitor, editSavingOf(added.id), { name: 'Test Saving First Name' })).path, '/');
  assert.equal((await save(second.visitor, editSavingOf(added.id), { name: 'Test Saving Second Name' })).path, '/');
  assert.equal((await savingsOf(first.householdId))[1].name, 'Test Saving Second Name', 'every save works, and the saving has the second name');
  const balances = (await balancesOf(first.householdId)).filter((b) => b.saving_id === added.id);
  assert.deepEqual(balances.map((b) => [b.amount, b.entered_by]), [['10.00', first.personId], ['20.00', second.personId]]);
  for (const balance of balances) assert.ok(balance.entered_at >= started && balance.entered_at <= new Date(Date.now() + 1000), 'with the time');
  for (const member of [first, second]) {
    const row = (await home(member.visitor)).savings.rows[1];
    assert.deepEqual([row.name, row.amount, row.line], ['Test Saving Second Name', '$20.00', `Updated ${shown(day(-2))} by ${second.who.name}. Counts toward no goal yet.`]);
  }
});

test('T60: a household taken through all five forms, with a rename, a move and a changed target, has a row for each save (R95)', async () => {
  const first = await household('sixty');
  const second = await joiner('sixty.second', first.householdId);
  const from = (await changesOf(first.householdId)).length;
  const started = new Date(Date.now() - 1000);
  await save(first.visitor, ADD_SAVING, { name: 'Test Saving Added', amount: '10', date: day(-3), goal: first.goalId });
  const [, added] = await savingsOf(first.householdId);
  await save(second.visitor, balanceOf(added.id), { amount: '20', date: day(-2) });
  await save(second.visitor, ADD_GOAL, { name: 'Test Goal Added', target: '200', date: day(60) });
  const [, goal] = await goalsOf(first.householdId);
  await save(first.visitor, editSavingOf(added.id), { name: 'Test Saving Renamed', goal: goal.id });
  await save(second.visitor, editGoalOf(first.goalId), { name: 'Test Goal', target: '650', date: day(45), saving: [] });
  const recorded = (await changesOf(first.householdId)).slice(from);
  const inOrder = (list) => [...list].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  assert.deepEqual(inOrder(recorded.map((c) => [c.person_id, c.item, c.field, c.item_id, c.before, c.after])), inOrder([
    [first.personId, 'saving', 'name', added.id, null, 'Test Saving Added'],
    [first.personId, 'saving', 'goal', added.id, null, first.goalId],
    [second.personId, 'goal', 'name', goal.id, null, 'Test Goal Added'],
    [first.personId, 'saving', 'name', added.id, 'Test Saving Added', 'Test Saving Renamed'],
    [first.personId, 'saving', 'goal', added.id, first.goalId, goal.id],
    [second.personId, 'goal', 'name', first.goalId, 'Test Goal', 'Test Goal'],
    [second.personId, 'goal', 'target_amount', first.goalId, '500.00', '650.00'],
    [second.personId, 'goal', 'target_date', first.goalId, day(30), day(45)],
    [second.personId, 'saving', 'goal', first.savingId, first.goalId, null],
  ]), 'a new saving, each save of a name, a new goal, a changed target and date, and a saving put on a goal or taken off one');
  for (const change of recorded) assert.ok(change.changed_at >= started && change.changed_at <= new Date(Date.now() + 1000), 'each with its time');
});
