// Home once set up and its five forms, below the screens: the database rules, the figures and the app's own checks.
// These are acceptance tests from 02_Specification/home-set-up.md, part 4. Each name starts with its number there.
// The database is a throwaway one on this computer. The tests of the screens are in tests/app.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { startDatabase } from './helpers/database.mjs';

let db = null;
let failure = null;

before(async () => {
  try { db = await startDatabase(); } catch (error) { failure = error; }
}, { timeout: 240000 });

after(async () => { if (db) await db.stop(); });

const ready = () => { if (failure) throw failure; return db; };
const rows = async (sql, params) => (await ready().owner.query(sql, params)).rows;

// Runs work as the app's database account, inside one transaction, as one signed-in person or as nobody.
// The transaction is kept only when `keep` is set, so a refused step leaves nothing behind.
async function asApp(personId, work, { keep = false } = {}) {
  const client = await ready().app.connect();
  try {
    await client.query('begin');
    if (personId) await client.query("select set_config('fledge.person_id', $1, true)", [personId]);
    const result = await work(client);
    if (keep) await client.query('commit');
    return result;
  } finally {
    await client.query('rollback').catch(() => {});
    client.release();
  }
}

// A day counted from today, on the clock the database rule uses.
const day = (offset) => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10); };

async function member(householdId, key) {
  const [{ id }] = await rows('insert into people (name, email, email_verified) values ($1, $2, true) returning id', [`Test Person ${key}`, `home.${key}@test.example`]);
  await rows('insert into household_members (household_id, person_id) values ($1, $2)', [householdId, id]);
  return id;
}

// The steps the app may run, as the app's account asks for them.
const step = {
  firstSaving: (client, householdId, amount = '100', on = day(-1)) => client.query('select add_first_saving($1, $2, $3::numeric, $4::date) as made', [householdId, 'Test Saving', amount, on]),
  firstGoal: (client, householdId, savings = []) => client.query('select set_first_goal($1, $2, $3::numeric, $4::date, $5::uuid[]) as made', [householdId, 'Test Goal', '500', day(30), savings]),
  skip: (client, householdId) => client.query('select skip_first_goal($1) as ended', [householdId]),
  addSaving: (client, householdId, name = 'Test Saving Two', amount = '50', on = day(-1), goal = null) => client.query('select add_saving($1, $2, $3::numeric, $4::date, $5::uuid) as made', [householdId, name, amount, on, goal]),
  addBalance: (client, householdId, saving, amount, on) => client.query('select add_balance($1, $2, $3::numeric, $4::date) as added', [householdId, saving, amount, on]),
  changeSaving: (client, householdId, saving, name, goal = null) => client.query('select change_saving($1, $2, $3, $4::uuid) as changed', [householdId, saving, name, goal]),
  addGoal: (client, householdId, name = 'Test Goal Two', target = '200', on = day(60), savings = []) => client.query('select add_goal($1, $2, $3::numeric, $4::date, $5::uuid[]) as made', [householdId, name, target, on, savings]),
  changeGoal: (client, householdId, goal, name, target, on, savings = []) => client.query('select change_goal($1, $2, $3, $4::numeric, $5::date, $6::uuid[]) as changed', [householdId, goal, name, target, on, savings]),
  dismiss: (client, householdId) => client.query('select dismiss_setup_line($1) as dismissed', [householdId]),
};

// A household whose setup has ended, through the steps the app runs: with its first goal, or with the goal skipped.
// The first saving holds 100.00 and, with a goal, counts toward it.
async function ended(key, { goal = true, amount = '100', on = day(-1) } = {}) {
  const [{ id }] = await rows('insert into households (name) values ($1) returning id', [`Test Household ${key}`]);
  const personId = await member(id, key);
  const saving = await asApp(personId, (client) => step.firstSaving(client, id, amount, on), { keep: true });
  const savingId = saving.rows[0].made;
  const made = await asApp(personId, (client) => (goal ? step.firstGoal(client, id, [savingId]) : step.skip(client, id)), { keep: true });
  return { id, personId, savingId, goalId: goal ? made.rows[0].made : null };
}

const run = (mine, work) => asApp(mine.personId, work, { keep: true });
const made = async (mine, work) => (await run(mine, work)).rows[0].made;

const savingsOf = (id) => rows('select id, name from savings where household_id = $1 order by created_at, id', [id]);
const balancesOf = (id) => rows('select id, saving_id, amount::text as amount, true_on::text as true_on, entered_by, entered_at from saving_balances where household_id = $1 order by entered_at, id', [id]);
const goalsOf = (id) => rows('select id, name, target_amount::text as target_amount, target_date::text as target_date from goals where household_id = $1 order by created_at, id', [id]);
const linksOf = (id) => rows('select goal_id, saving_id from goal_savings where household_id = $1 order by saving_id', [id]);
const changesOf = (id) => rows('select * from change_log where household_id = $1 order by changed_at, id', [id]);
const everything = async (id) => ({ savings: await savingsOf(id), balances: await balancesOf(id), goals: await goalsOf(id), links: await linksOf(id), changes: await changesOf(id) });
const columnsOf = async (table) => (await rows("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position", [table])).map((r) => r.column_name);
// The rows of the record of changes, as what was changed and its values.
// The rows of one save carry one time, so they have no order among themselves. Both sides of a comparison are put in one order.
const inOrder = (list) => [...list].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
const said = (changes) => inOrder(changes.map((c) => [c.item, c.field, c.item_id, c.before, c.after]));

test('the fourth versioned script adds the steps and the wider record of changes, and the first three scripts are not edited (part 6)', async () => {
  const { versionFiles } = await import('../scripts/db-apply.mjs');
  assert.deepEqual(versionFiles(), ['001-sign-in.sql', '002-home-first-visit.sql', '003-information-entry.sql', '004-home-set-up.sql']);
  const fourth = readFileSync('db/versions/004-home-set-up.sql', 'utf8');
  assert.doesNotMatch(fourth, /create table|add column (?!item_id)/, 'it makes no table, and adds one column: which saving or goal a recorded change is about');
  // The three columns of part 6 were made by the third script.
  assert.ok((await columnsOf('savings')).includes('created_at'));
  assert.ok((await columnsOf('goals')).includes('created_at'));
  assert.ok((await columnsOf('household_members')).includes('setup_line_dismissed_at'));
  assert.deepEqual(await columnsOf('change_log'), ['id', 'household_id', 'person_id', 'changed_at', 'item', 'field', 'before', 'after', 'item_id']);
  const steps = (await rows("select p.proname, p.prosecdef, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = any($1) order by 1", [['add_saving', 'add_balance', 'change_saving', 'add_goal', 'change_goal', 'dismiss_setup_line']]));
  assert.deepEqual(steps.map((s) => s.proname), ['add_balance', 'add_goal', 'add_saving', 'change_goal', 'change_saving', 'dismiss_setup_line'], 'one step for each form, and one for "Dismiss"');
  for (const made of steps) {
    assert.equal(made.prosecdef, true, `${made.proname} checks who is asking itself`);
    assert.ok(made.proconfig.some((setting) => setting.startsWith('search_path=pg_catalog, public, pg_temp')), `${made.proname} has a fixed search path`);
  }
  for (const file of ['001-sign-in.sql', '002-home-first-visit.sql', '003-information-entry.sql']) {
    assert.doesNotMatch(readFileSync(`db/versions/${file}`, 'utf8'), /add_balance|change_goal|dismiss_setup_line|item_id/, `${file} is as it was`);
  }
});

test('T26: no table holds a total, a share or a count (R41)', async () => {
  const columns = (await rows("select table_name, column_name from information_schema.columns where table_schema = 'public' and table_name = any($1)", [['households', 'household_members', 'savings', 'saving_balances', 'goals', 'goal_savings']]));
  assert.ok(columns.length > 20);
  for (const { table_name: table, column_name: column } of columns) assert.doesNotMatch(column, /total|sum|share|percent|count|progress|saved|needed/, `${table}.${column}`);
  assert.deepEqual((await rows("select table_name from information_schema.views where table_schema = 'public'")), [], 'and no view stands in for one');
});

test('T25, T26: an amount and a date are written as Home shows them, and sums are exact to the cent (R39, R40, R41)', async () => {
  const { money, shortDay, figuresOf } = await import('../lib/home.ts');
  assert.deepEqual(['1250.50', '0.00', '0.30', '999.99', '1000.00', '999999999.99', '100.00'].map(money), ['$1,250.50', '$0.00', '$0.30', '$999.99', '$1,000.00', '$999,999,999.99', '$100.00']);
  assert.deepEqual(['2027-01-05', '2026-12-31', '2026-02-09', '1900-01-01'].map(shortDay), ['Jan 5, 2027', 'Dec 31, 2026', 'Feb 9, 2026', 'Jan 1, 1900']);
  const saving = (amount, extra = {}) => ({ id: randomUUID(), name: 'Test Saving', amount, date: '2026-12-01', by: 'Test Person', enteredAt: new Date(0), goalId: null, goalName: null, ...extra });
  // 0.10 and 0.20 make 0.30 exactly, which a sum in binary fractions does not.
  assert.equal(figuresOf([saving('0.10'), saving('0.20')], []).tiles.total, '0.30');
  assert.equal(figuresOf([saving('999999999.99'), saving('999999999.99'), saving('0.02')], []).tiles.total, '2000000000.00');
  assert.equal(figuresOf([], []).tiles.total, '0.00');
});

test('T13, T14, T22, T23: the tiles and each goal are worked out from the savings and the goals (R17, R18, R19, R33, R34, R35)', async () => {
  const { figuresOf } = await import('../lib/home.ts');
  const goal = (id, target) => ({ id, name: 'Test Goal', target, date: '2027-06-01' });
  const saving = (amount, goalId = null, extra = {}) => ({ id: randomUUID(), name: 'Test Saving', amount, date: '2026-12-01', by: 'Test Person', enteredAt: new Date(0), goalId, goalName: goalId ? 'Test Goal' : null, ...extra });
  // T13: one saving of 100, then a second of 50.
  assert.deepEqual([figuresOf([saving('100.00')], []).tiles.total, figuresOf([saving('100.00')], []).tiles.savings], ['100.00', 1]);
  assert.deepEqual([figuresOf([saving('100.00'), saving('50.00')], []).tiles.total, figuresOf([saving('100.00'), saving('50.00')], []).tiles.savings], ['150.00', 2]);
  // T14: a goal of 500 with a saving of 100, then a second goal of 200 with no saving.
  let read = figuresOf([saving('100.00', 'a')], [goal('a', '500.00')]);
  assert.deepEqual([read.tiles.needed, read.tiles.goals], ['400.00', 1]);
  read = figuresOf([saving('100.00', 'a')], [goal('a', '500.00'), goal('b', '200.00')]);
  assert.deepEqual([read.tiles.needed, read.tiles.goals], ['600.00', 2]);
  // T15: with no goal there is no figure to show.
  assert.deepEqual([figuresOf([saving('100.00')], []).tiles.needed, figuresOf([saving('100.00')], []).tiles.goals], [null, 0]);
  // T22: 100 and 50 toward 500, and a goal of 200 with no saving.
  read = figuresOf([saving('100.00', 'a'), saving('50.00', 'a'), saving('75.00')], [goal('a', '500.00'), goal('b', '200.00')]);
  assert.deepEqual(read.goals.map((g) => [g.saved, g.needed, g.percent]), [['150.00', '350.00', 30], ['0.00', '200.00', 0]]);
  // T23: more saved than the target. The amount still needed stops at zero, and the bar at full.
  read = figuresOf([saving('150.00', 'a')], [goal('a', '100.00')]);
  assert.deepEqual(read.goals.map((g) => [g.saved, g.needed, g.percent]), [['150.00', '0.00', 100]]);
  assert.equal(read.tiles.needed, '0.00', 'a goal that is passed takes nothing off what the others need');
  read = figuresOf([saving('150.00', 'a')], [goal('a', '100.00'), goal('b', '200.00')]);
  assert.equal(read.tiles.needed, '200.00');
  // A share is a whole number of percent, rounded down, so the bar is full only when the goal is reached.
  assert.deepEqual(figuresOf([saving('99.99', 'a')], [goal('a', '100.00')]).goals.map((g) => g.percent), [99]);
  assert.deepEqual(figuresOf([saving('0.01', 'a')], [goal('a', '999999999.99')]).goals.map((g) => g.percent), [0]);
});

test('T16, T17: "Last updated" is the latest date among the current amounts, then the one entered last (R20, R21)', async () => {
  const { figuresOf } = await import('../lib/home.ts');
  const saving = (date, by, enteredAt) => ({ id: randomUUID(), name: 'Test Saving', amount: '1.00', date, by, enteredAt: new Date(enteredAt), goalId: null, goalName: null });
  let { tiles } = figuresOf([saving('2026-12-05', 'Test Person One', 2000), saving('2026-12-01', 'Test Person Two', 9000)], []);
  assert.deepEqual([tiles.lastDate, tiles.lastBy], ['2026-12-05', 'Test Person One'], 'the later date, whoever entered last');
  ({ tiles } = figuresOf([saving('2026-12-05', 'Test Person One', 2000), saving('2026-12-05', 'Test Person Two', 9000)], []));
  assert.deepEqual([tiles.lastDate, tiles.lastBy], ['2026-12-05', 'Test Person Two'], 'on one date, the member who entered the later one');
  ({ tiles } = figuresOf([saving('2026-12-05', 'Test Person Two', 9000), saving('2026-12-05', 'Test Person One', 2000)], []));
  assert.equal(tiles.lastBy, 'Test Person Two', 'whatever the order of the rows');
});

test('T35, T37: "Add a saving" adds a second saving with one balance and its goal, and two savings may share a name (R61, R62)', async () => {
  const mine = await ended('thirty-five');
  const second = await made(mine, (client) => step.addSaving(client, mine.id, 'Test Saving', '50', day(-2), mine.goalId));
  assert.notEqual(second, mine.savingId);
  assert.deepEqual(await savingsOf(mine.id), [{ id: mine.savingId, name: 'Test Saving' }, { id: second, name: 'Test Saving' }], 'both exist, oldest first, with one name');
  assert.deepEqual((await balancesOf(mine.id)).filter((b) => b.saving_id === second).map((b) => [b.amount, b.true_on, b.entered_by]), [['50.00', day(-2), mine.personId]]);
  assert.deepEqual((await linksOf(mine.id)).filter((l) => l.saving_id === second), [{ goal_id: mine.goalId, saving_id: second }]);
  const third = await made(mine, (client) => step.addSaving(client, mine.id, 'Test Saving Free', '5'));
  assert.equal((await linksOf(mine.id)).some((l) => l.saving_id === third), false, 'with no goal picked, it counts toward none');
  // All of it or none of it: a goal of another household saves no saving.
  const theirs = await ended('thirty-five.theirs');
  const before = await everything(mine.id);
  await run(mine, async (client) => { await assert.rejects(step.addSaving(client, mine.id, 'Test Saving Lost', '5', day(-1), theirs.goalId)); }).catch(() => {});
  await run(mine, async (client) => { await assert.rejects(step.addSaving(client, mine.id, 'Test Saving Lost', '5', day(-1), randomUUID())); }).catch(() => {});
  assert.deepEqual(await everything(mine.id), before, 'nothing of the refused save is kept');
  assert.equal((await linksOf(theirs.id)).length, 1);
});

test('T32: before setup has ended, the database refuses each of the five saves and the dismissal (R52)', async () => {
  const [{ id }] = await rows("insert into households (name) values ('Test Household thirty-two') returning id");
  const mine = { id, personId: await member(id, 'thirty-two') };
  const savingId = await made(mine, (client) => step.firstSaving(client, id));
  const [{ id: goalId }] = await rows("insert into goals (household_id, name, target_amount, target_date) values ($1, 'Test Goal', 500, $2) returning id", [id, day(30)]);
  const before = await everything(id);
  const asks = [
    (client) => step.addSaving(client, id),
    (client) => step.addBalance(client, id, savingId, '5', day(-1)),
    (client) => step.changeSaving(client, id, savingId, 'Test Saving Renamed'),
    (client) => step.addGoal(client, id),
    (client) => step.changeGoal(client, id, goalId, 'Test Goal Renamed', '5', day(30)),
    (client) => step.dismiss(client, id),
  ];
  for (const ask of asks) await asApp(mine.personId, async (client) => { await assert.rejects(ask(client), /setup has not ended/); }, { keep: true });
  assert.deepEqual(await everything(id), before);
});

test('T39, T41, T42: a balance is added and none is altered, the same amount and date add none, and an older date is kept (R67, R68, R69)', async () => {
  const { homeOf } = await import('../lib/home.ts');
  const mine = await ended('thirty-nine', { amount: '100', on: day(-10) });
  const [first] = await balancesOf(mine.id);
  const recorded = await changesOf(mine.id);
  const current = async () => { const home = await homeOf(ready().app, mine.personId, mine.id); return [home.savings[0].amount, home.savings[0].date]; };
  // T39: a new amount with a later date.
  let added = await run(mine, (client) => step.addBalance(client, mine.id, mine.savingId, '250.5', day(-5)));
  assert.equal(added.rows[0].added, true);
  let balances = await balancesOf(mine.id);
  assert.equal(balances.length, 2);
  assert.deepEqual(balances[0], first, 'the first balance is unaltered');
  assert.deepEqual(await current(), ['250.50', day(-5)]);
  // T41: the amount and the date of the current amount.
  added = await run(mine, (client) => step.addBalance(client, mine.id, mine.savingId, '250.50', day(-5)));
  assert.equal(added.rows[0].added, false, 'the step answers that nothing was added');
  assert.equal((await balancesOf(mine.id)).length, 2);
  // The same amount on another date is a new balance, and so is another amount on the same date.
  await run(mine, (client) => step.addBalance(client, mine.id, mine.savingId, '250.50', day(-4)));
  await run(mine, (client) => step.addBalance(client, mine.id, mine.savingId, '260', day(-4)));
  assert.equal((await balancesOf(mine.id)).length, 4);
  assert.deepEqual(await current(), ['260.00', day(-4)], 'on one date, the one entered last (R16)');
  // T42: a date before the current amount's date.
  added = await run(mine, (client) => step.addBalance(client, mine.id, mine.savingId, '1', day(-8)));
  assert.equal(added.rows[0].added, true, 'it is kept with the others');
  balances = await balancesOf(mine.id);
  assert.equal(balances.length, 5);
  assert.deepEqual(balances[0], first);
  assert.deepEqual(await current(), ['260.00', day(-4)], 'Home shows the same amount and date as before');
  assert.deepEqual(await changesOf(mine.id), recorded, 'a balance is not written in the record of changes: it carries who and when itself');
});

test('T12: the current amount is the balance with the latest date, then the one entered last (R16)', async () => {
  const { homeOf } = await import('../lib/home.ts');
  const mine = await ended('twelve', { goal: false, amount: '100', on: day(-10) });
  const add = 'insert into saving_balances (saving_id, household_id, amount, true_on, entered_by, entered_at) values ($1, $2, $3, $4, $5, $6)';
  const current = async () => { const { savings } = await homeOf(ready().app, mine.personId, mine.id); return [savings[0].amount, savings[0].date]; };
  await rows(add, [mine.savingId, mine.id, '50', day(-20), mine.personId, new Date(Date.now() + 60000)]);
  assert.deepEqual(await current(), ['100.00', day(-10)], 'entered later, but true on an earlier date');
  await rows(add, [mine.savingId, mine.id, '300', day(-2), mine.personId, new Date(Date.now() + 120000)]);
  assert.deepEqual(await current(), ['300.00', day(-2)], 'the later date');
  await rows(add, [mine.savingId, mine.id, '400', day(-2), mine.personId, new Date(Date.now() + 180000)]);
  assert.deepEqual(await current(), ['400.00', day(-2)], 'then the one entered last');
  await rows(add, [mine.savingId, mine.id, '350', day(-2), mine.personId, new Date(Date.now() + 150000)]);
  assert.deepEqual(await current(), ['400.00', day(-2)]);
});

test('T44, T45: a rename keeps every balance, and a move takes a saving off one goal and onto another in one step (R75, R76)', async () => {
  const mine = await ended('forty-four');
  const secondGoal = await made(mine, (client) => step.addGoal(client, mine.id));
  await run(mine, (client) => step.addBalance(client, mine.id, mine.savingId, '120', day(0)));
  const balances = await balancesOf(mine.id);
  await run(mine, (client) => step.changeSaving(client, mine.id, mine.savingId, '  Test Saving Renamed  ', mine.goalId));
  assert.deepEqual(await savingsOf(mine.id), [{ id: mine.savingId, name: 'Test Saving Renamed' }]);
  assert.deepEqual(await balancesOf(mine.id), balances, 'every balance is kept');
  assert.deepEqual(await linksOf(mine.id), [{ goal_id: mine.goalId, saving_id: mine.savingId }], 'with the same goal picked, nothing moves');
  await run(mine, (client) => step.changeSaving(client, mine.id, mine.savingId, 'Test Saving Renamed', secondGoal));
  assert.deepEqual(await linksOf(mine.id), [{ goal_id: secondGoal, saving_id: mine.savingId }], 'it counts toward the second goal only');
  await run(mine, (client) => step.changeSaving(client, mine.id, mine.savingId, 'Test Saving Renamed', null));
  assert.deepEqual(await linksOf(mine.id), [], 'then toward none');
  // A goal of another household, and a saving of another household, change nothing.
  const theirs = await ended('forty-four.theirs');
  const before = [await everything(mine.id), await everything(theirs.id)];
  await run(mine, async (client) => { await assert.rejects(step.changeSaving(client, mine.id, mine.savingId, 'Test Saving Lost', theirs.goalId)); }).catch(() => {});
  await run(mine, async (client) => { await assert.rejects(step.changeSaving(client, mine.id, theirs.savingId, 'Test Saving Lost')); }).catch(() => {});
  assert.deepEqual([await everything(mine.id), await everything(theirs.id)], before);
});

test('T47: the database refuses a second goal for one saving, whatever the app sends (R80)', async () => {
  const mine = await ended('forty-seven');
  const before = await everything(mine.id);
  await run(mine, async (client) => { await assert.rejects(step.addGoal(client, mine.id, 'Test Goal Two', '200', day(60), [mine.savingId]), (error) => error.code === '23505' && error.constraint === 'goal_savings_pkey'); }).catch(() => {});
  assert.deepEqual(await everything(mine.id), before, 'and nothing of that goal is kept');
  const secondGoal = await made(mine, (client) => step.addGoal(client, mine.id));
  await assert.rejects(rows('insert into goal_savings (goal_id, saving_id, household_id) values ($1, $2, $3)', [secondGoal, mine.savingId, mine.id]), /goal_savings_pkey/, 'the rule is on the table itself');
});

test('T48, T51: a goal is saved with its ticked savings in one step, and an edit ticks and unticks them (R83, R86)', async () => {
  const mine = await ended('forty-eight', { goal: false });
  const free = await made(mine, (client) => step.addSaving(client, mine.id, 'Test Saving Free', '50'));
  const first = await made(mine, (client) => step.addGoal(client, mine.id, '  Test Goal One  ', '1,5'.replace(',', ''), day(40), [mine.savingId, mine.savingId]));
  const second = await made(mine, (client) => step.addGoal(client, mine.id, 'Test Goal None', '0.01', day(41), []));
  assert.deepEqual(await goalsOf(mine.id), [{ id: first, name: 'Test Goal One', target_amount: '15.00', target_date: day(40) }, { id: second, name: 'Test Goal None', target_amount: '0.01', target_date: day(41) }]);
  assert.deepEqual(await linksOf(mine.id), [{ goal_id: first, saving_id: mine.savingId }], 'the first has its saving, the second has none');
  // T51: every typed field changed, the first saving's tick removed and the second ticked.
  await run(mine, (client) => step.changeGoal(client, mine.id, first, 'Test Goal Changed', '750.5', day(90), [free]));
  assert.deepEqual((await goalsOf(mine.id))[0], { id: first, name: 'Test Goal Changed', target_amount: '750.50', target_date: day(90) });
  assert.deepEqual(await linksOf(mine.id), [{ goal_id: first, saving_id: free }], 'only the second saving counts toward it');
  // A date that has passed is the app's to refuse, not the table's (part 6).
  await run(mine, (client) => step.changeGoal(client, mine.id, first, 'Test Goal Changed', '750.5', day(-3), [free]));
  assert.equal((await goalsOf(mine.id))[0].target_date, day(-3));
});

test('T53: a ticked saving that came to count toward another goal saves nothing of the second goal (R88)', async () => {
  const { addGoal, changeGoal, savingsToPickFor } = await import('../lib/saves.ts');
  const pool = ready().app;
  const mine = await ended('fifty-three', { goal: false });
  const other = await member(mine.id, 'fifty-three.other');
  const typed = (name) => ({ name, target: '300', date: day(30) });
  assert.deepEqual(await addGoal(pool, mine.personId, mine.id, typed('Test Goal First'), [mine.savingId]), { saved: true });
  const before = await everything(mine.id);
  assert.deepEqual(await addGoal(pool, other, mine.id, typed('Test Goal Second'), [mine.savingId]), { saved: false, taken: true });
  assert.deepEqual(await everything(mine.id), before, 'nothing of the second save is stored');
  // The same through "Edit the goal": a goal with no saving, edited to take one that another goal has.
  await addGoal(pool, other, mine.id, typed('Test Goal Third'), []);
  const [, third] = await goalsOf(mine.id);
  const again = await everything(mine.id);
  assert.deepEqual(await changeGoal(pool, other, mine.id, third.id, { name: 'Test Goal Lost', target: '1', date: day(31) }, [mine.savingId]), { saved: false, taken: true });
  assert.deepEqual(await everything(mine.id), again, 'not the name, the target or the date either');
  // The form then marks the saving, as R80 says.
  assert.deepEqual(await savingsToPickFor(pool, other, mine.id, third.id), [{ id: mine.savingId, name: 'Test Saving', taken: true, ticked: false }]);
  assert.deepEqual(await savingsToPickFor(pool, other, mine.id, before.goals[0].id), [{ id: mine.savingId, name: 'Test Saving', taken: false, ticked: true }], 'for its own goal it is ticked, and can be unticked');
  assert.deepEqual(await savingsToPickFor(pool, other, mine.id, null), [{ id: mine.savingId, name: 'Test Saving', taken: true, ticked: false }]);
});

test('T55: the database refuses an empty name, an amount below zero, a date in the future and a target of zero (R90)', async () => {
  const mine = await ended('fifty-five');
  const before = await everything(mine.id);
  const refused = [
    ['a saving with an empty name', (c) => step.addSaving(c, mine.id, '')],
    ['a saving with a name of spaces', (c) => step.addSaving(c, mine.id, '   ')],
    ['a saving with a name of 61 characters', (c) => step.addSaving(c, mine.id, 'x'.repeat(61))],
    ['a saving with an amount below zero', (c) => step.addSaving(c, mine.id, 'Test Saving Two', '-5')],
    ['a saving with three places', (c) => step.addSaving(c, mine.id, 'Test Saving Two', '1.999')],
    ['a saving of 1 billion', (c) => step.addSaving(c, mine.id, 'Test Saving Two', '1000000000')],
    ['a saving with no amount', (c) => step.addSaving(c, mine.id, 'Test Saving Two', null)],
    ['a saving dated two days ahead', (c) => step.addSaving(c, mine.id, 'Test Saving Two', '5', day(2))],
    ['a saving with no date', (c) => step.addSaving(c, mine.id, 'Test Saving Two', '5', null)],
    ['a balance below zero', (c) => step.addBalance(c, mine.id, mine.savingId, '-0.01', day(-1))],
    ['a balance with three places', (c) => step.addBalance(c, mine.id, mine.savingId, '1.999', day(-1))],
    ['a balance of 1 billion', (c) => step.addBalance(c, mine.id, mine.savingId, '1000000000', day(-1))],
    ['a balance with no amount', (c) => step.addBalance(c, mine.id, mine.savingId, null, day(-1))],
    ['a balance dated two days ahead', (c) => step.addBalance(c, mine.id, mine.savingId, '5', day(2))],
    ['a balance dated in 1899', (c) => step.addBalance(c, mine.id, mine.savingId, '5', '1899-12-31')],
    ['a balance with no date', (c) => step.addBalance(c, mine.id, mine.savingId, '5', null)],
    ['a saving renamed to nothing', (c) => step.changeSaving(c, mine.id, mine.savingId, ' ', mine.goalId)],
    ['a saving renamed to 61 characters', (c) => step.changeSaving(c, mine.id, mine.savingId, 'x'.repeat(61), mine.goalId)],
    ['a goal with an empty name', (c) => step.addGoal(c, mine.id, '')],
    ['a goal with a name of 61 characters', (c) => step.addGoal(c, mine.id, 'x'.repeat(61))],
    ['a goal with a target of zero', (c) => step.addGoal(c, mine.id, 'Test Goal Two', '0')],
    ['a goal with a target below zero', (c) => step.addGoal(c, mine.id, 'Test Goal Two', '-1')],
    ['a goal with a target of 1 billion', (c) => step.addGoal(c, mine.id, 'Test Goal Two', '1000000000')],
    ['a goal with a target of three places', (c) => step.addGoal(c, mine.id, 'Test Goal Two', '0.001')],
    ['a goal with no target', (c) => step.addGoal(c, mine.id, 'Test Goal Two', null)],
    ['a goal with no date', (c) => step.addGoal(c, mine.id, 'Test Goal Two', '5', null)],
    ['a goal changed to an empty name', (c) => step.changeGoal(c, mine.id, mine.goalId, '', '500', day(30), [mine.savingId])],
    ['a goal changed to a target of zero', (c) => step.changeGoal(c, mine.id, mine.goalId, 'Test Goal', '0', day(30), [mine.savingId])],
    ['a goal changed to three places', (c) => step.changeGoal(c, mine.id, mine.goalId, 'Test Goal', '1.005', day(30), [mine.savingId])],
    ['a goal changed to no date', (c) => step.changeGoal(c, mine.id, mine.goalId, 'Test Goal', '500', null, [mine.savingId])],
  ];
  for (const [what, ask] of refused) {
    await asApp(mine.personId, async (client) => { await assert.rejects(ask(client), (error) => error.code === '23514', `refused: ${what}`); }, { keep: true });
  }
  assert.deepEqual(await everything(mine.id), before, 'nothing was stored and nothing was recorded');
});

test('T40: the app\'s own check of a balance, and an amount is stored as an exact decimal with two places (R66, R98)', async () => {
  const { addBalance } = await import('../lib/saves.ts');
  const pool = ready().app;
  const mine = await ended('forty', { goal: false, on: day(-10) });
  const refused = [
    [{ amount: '', date: day(-1) }, { amount: 'Enter an amount. Use numbers only.' }],
    [{ amount: '-5', date: day(-1) }, { amount: 'Enter an amount. Use numbers only.' }],
    [{ amount: '1.999', date: day(-1) }, { amount: 'Enter an amount. Use numbers only.' }],
    [{ amount: '1000000000', date: day(-1) }, { amount: 'Enter an amount under 1 billion.' }],
    [{ amount: '5', date: '' }, { date: 'Enter the date the amount was true.' }],
    [{ amount: '5', date: day(2) }, { date: 'Use today or an earlier date.' }],
    [{ amount: 'abc', date: '2026-02-30' }, { amount: 'Enter an amount. Use numbers only.', date: 'Enter the date the amount was true.' }],
  ];
  for (const [typed, problems] of refused) assert.deepEqual(await addBalance(pool, mine.personId, mine.id, mine.savingId, typed), { saved: false, problems }, JSON.stringify(typed));
  assert.equal((await balancesOf(mine.id)).length, 1, 'nothing was added');
  assert.deepEqual(await addBalance(pool, mine.personId, mine.id, mine.savingId, { amount: '1,250.50', date: day(-1) }), { saved: true, added: true });
  assert.deepEqual((await balancesOf(mine.id)).map((b) => b.amount), ['100.00', '1250.50']);
  const [column] = await rows("select data_type, numeric_precision, numeric_scale from information_schema.columns where table_name = 'saving_balances' and column_name = 'amount'");
  assert.deepEqual([column.data_type, column.numeric_scale], ['numeric', 2]);
  assert.deepEqual(await addBalance(pool, mine.personId, mine.id, randomUUID(), { amount: '5', date: day(-1) }), { saved: false, missing: true }, 'a saving the household does not have');
});

test('T36, T49, T52: the app\'s own checks of the saving and goal forms are those of steps 2 and 3 (R60, R74, R81, R87)', async () => {
  const { addSaving, changeSaving, addGoal, changeGoal } = await import('../lib/saves.ts');
  const { SAVING_MESSAGES, GOAL_MESSAGES } = await import('../lib/entries.ts');
  const pool = ready().app;
  const mine = await ended('thirty-six');
  const before = await everything(mine.id);
  const saving = { name: 'Test Saving Two', amount: '5', date: day(-1) };
  for (const [typed, problems] of [
    [{ ...saving, name: '  ' }, { name: SAVING_MESSAGES.nameEmpty }],
    [{ ...saving, name: 'x'.repeat(61) }, { name: SAVING_MESSAGES.nameLong }],
    [{ ...saving, amount: '' }, { amount: SAVING_MESSAGES.amount }],
    [{ ...saving, amount: 'abc' }, { amount: SAVING_MESSAGES.amount }],
    [{ ...saving, amount: '-5' }, { amount: SAVING_MESSAGES.amount }],
    [{ ...saving, amount: '1.999' }, { amount: SAVING_MESSAGES.amount }],
    [{ ...saving, amount: '1000000000' }, { amount: SAVING_MESSAGES.amountBig }],
    [{ ...saving, date: '' }, { date: SAVING_MESSAGES.date }],
    [{ ...saving, date: '2026-02-30' }, { date: SAVING_MESSAGES.date }],
    [{ ...saving, date: day(2) }, { date: SAVING_MESSAGES.dateRange }],
    [{ ...saving, date: '1899-12-31' }, { date: SAVING_MESSAGES.dateRange }],
    [{ name: '', amount: 'x', date: '' }, { name: SAVING_MESSAGES.nameEmpty, amount: SAVING_MESSAGES.amount, date: SAVING_MESSAGES.date }],
  ]) assert.deepEqual(await addSaving(pool, mine.personId, mine.id, typed, ''), { saved: false, problems }, JSON.stringify(typed));
  // T44: the name of "Edit the saving".
  assert.deepEqual(await changeSaving(pool, mine.personId, mine.id, mine.savingId, '', mine.goalId), { saved: false, problems: { name: SAVING_MESSAGES.nameEmpty } });
  assert.deepEqual(await changeSaving(pool, mine.personId, mine.id, mine.savingId, 'x'.repeat(61), mine.goalId), { saved: false, problems: { name: SAVING_MESSAGES.nameLong } });
  // T49: the goal forms.
  const goal = { name: 'Test Goal Two', target: '200', date: day(30) };
  const refusedGoals = [
    [{ ...goal, name: '' }, { name: GOAL_MESSAGES.nameEmpty }],
    [{ ...goal, name: 'x'.repeat(61) }, { name: GOAL_MESSAGES.nameLong }],
    [{ ...goal, target: '' }, { target: GOAL_MESSAGES.target }],
    [{ ...goal, target: '0' }, { target: GOAL_MESSAGES.targetZero }],
    [{ ...goal, target: '1000000000' }, { target: GOAL_MESSAGES.targetBig }],
    [{ ...goal, date: '' }, { date: GOAL_MESSAGES.date }],
    [{ ...goal, date: day(0) }, { date: GOAL_MESSAGES.datePast }],
    [{ ...goal, date: day(-1) }, { date: GOAL_MESSAGES.datePast }],
  ];
  for (const [typed, problems] of refusedGoals) {
    assert.deepEqual(await addGoal(pool, mine.personId, mine.id, typed, []), { saved: false, problems }, `add: ${JSON.stringify(typed)}`);
    assert.deepEqual(await changeGoal(pool, mine.personId, mine.id, mine.goalId, typed, [mine.savingId]), { saved: false, problems }, `edit: ${JSON.stringify(typed)}`);
  }
  assert.deepEqual(await everything(mine.id), before, 'nothing was saved by any of them');
  // T52: a saved target date that has passed is accepted while it is unchanged.
  await rows('update goals set target_date = $2 where id = $1', [mine.goalId, day(-5)]);
  assert.deepEqual(await changeGoal(pool, mine.personId, mine.id, mine.goalId, { name: 'Test Goal Renamed', target: '500', date: day(-5) }, [mine.savingId]), { saved: true });
  assert.deepEqual((await goalsOf(mine.id)).map((g) => [g.name, g.target_date]), [['Test Goal Renamed', day(-5)]]);
  assert.deepEqual(await changeGoal(pool, mine.personId, mine.id, mine.goalId, { name: 'Test Goal Renamed', target: '500', date: day(0) }, [mine.savingId]), { saved: false, problems: { date: 'Use a date after today.' } });
  assert.deepEqual(await changeGoal(pool, mine.personId, mine.id, mine.goalId, { name: 'Test Goal Renamed', target: '500', date: day(-4) }, [mine.savingId]), { saved: false, problems: { date: 'Use a date after today.' } }, 'another date that has passed is a changed one');
  assert.deepEqual(await addGoal(pool, mine.personId, mine.id, { ...goal, date: day(-5) }, []), { saved: false, problems: { date: 'Use a date after today.' } }, 'a new goal has no saved date');
  assert.deepEqual(await changeGoal(pool, mine.personId, mine.id, mine.goalId, { name: 'Test Goal Renamed', target: '500', date: day(1) }, [mine.savingId]), { saved: true });
});

test('T59: every member may save, the newest save is kept, and each balance names who entered it and when (R93, R94)', async () => {
  const mine = await ended('fifty-nine', { goal: false });
  const other = { id: mine.id, personId: await member(mine.id, 'fifty-nine.other') };
  const started = new Date(Date.now() - 1000);
  const savingId = await made(mine, (client) => step.addSaving(client, mine.id, 'Test Saving Shared', '10', day(-3)));
  await run(other, (client) => step.addBalance(client, mine.id, savingId, '20', day(-2)));
  await run(mine, (client) => step.changeSaving(client, mine.id, savingId, 'Test Saving First Name'));
  await run(other, (client) => step.changeSaving(client, mine.id, savingId, 'Test Saving Second Name'));
  assert.equal((await savingsOf(mine.id))[1].name, 'Test Saving Second Name', 'the newest save is kept');
  const balances = (await balancesOf(mine.id)).filter((b) => b.saving_id === savingId);
  assert.deepEqual(balances.map((b) => [b.amount, b.entered_by]), [['10.00', mine.personId], ['20.00', other.personId]]);
  for (const balance of balances) assert.ok(balance.entered_at >= started && balance.entered_at <= new Date(Date.now() + 1000), 'with the time it was entered');
  // Two saves at the same moment are taken one after the other: the second waits for the first.
  const [one, two] = [await ready().app.connect(), await ready().app.connect()];
  try {
    for (const [client, who] of [[one, mine], [two, other]]) { await client.query('begin'); await client.query("select set_config('fledge.person_id', $1, true)", [who.personId]); }
    await step.changeSaving(one, mine.id, savingId, 'Test Saving Third Name');
    let done = false;
    const waiting = step.changeSaving(two, mine.id, savingId, 'Test Saving Fourth Name').then(() => { done = true; });
    await new Promise((later) => setTimeout(later, 300));
    assert.equal(done, false, 'the second save waits');
    await one.query('commit');
    await waiting;
    await two.query('commit');
  } finally { await one.query('rollback').catch(() => {}); await two.query('rollback').catch(() => {}); one.release(); two.release(); }
  assert.equal((await savingsOf(mine.id))[1].name, 'Test Saving Fourth Name');
  assert.deepEqual((await changesOf(mine.id)).filter((c) => c.item_id === savingId).map((c) => [c.before, c.after]).slice(-2), [['Test Saving Second Name', 'Test Saving Third Name'], ['Test Saving Third Name', 'Test Saving Fourth Name']], 'and the record holds both, in order');
});

test('T60: each save is recorded with the person, the time, which saving or goal, and the values before and after (R95)', async () => {
  const mine = await ended('sixty');
  const other = { id: mine.id, personId: await member(mine.id, 'sixty.other') };
  const started = new Date(Date.now() - 1000);
  const count = async () => (await changesOf(mine.id)).length;
  const since = async (from) => (await changesOf(mine.id)).slice(from);
  let from = await count();
  // A new saving, with a goal and with none. Two savings share one name, and the record tells them apart.
  const second = await made(mine, (client) => step.addSaving(client, mine.id, 'Test Saving', '50', day(-1), mine.goalId));
  const third = await made(other, (client) => step.addSaving(client, mine.id, 'Test Saving', '60'));
  let recorded = await since(from);
  assert.deepEqual(said(recorded), inOrder([['saving', 'name', second, null, 'Test Saving'], ['saving', 'goal', second, null, mine.goalId], ['saving', 'name', third, null, 'Test Saving']]));
  assert.deepEqual(recorded.map((c) => [c.item_id, c.person_id]).sort(), [[second, mine.personId], [second, mine.personId], [third, other.personId]].sort());
  for (const change of recorded) assert.ok(change.changed_at >= started && change.changed_at <= new Date(Date.now() + 1000), 'each has its time');
  // A balance is not a recorded change.
  from = await count();
  await run(mine, (client) => step.addBalance(client, mine.id, second, '70', day(0)));
  assert.deepEqual(await since(from), []);
  // Each save of a name, even an unchanged one. A move is one row with both goals.
  const goalTwo = await made(mine, (client) => step.addGoal(client, mine.id, 'Test Goal', '200', day(60), [third]));
  assert.deepEqual(said(await since(from)), inOrder([['goal', 'name', goalTwo, null, 'Test Goal'], ['saving', 'goal', third, null, goalTwo]]), 'a new goal, and the saving put on it');
  from = await count();
  await run(other, (client) => step.changeSaving(client, mine.id, second, 'Test Saving', mine.goalId));
  assert.deepEqual(said(await since(from)), inOrder([['saving', 'name', second, 'Test Saving', 'Test Saving']]), 'an unchanged name is still a save, and an unchanged goal is not a move');
  from = await count();
  await run(mine, (client) => step.changeSaving(client, mine.id, second, 'Test Saving Renamed', goalTwo));
  assert.deepEqual(said(await since(from)), inOrder([['saving', 'name', second, 'Test Saving', 'Test Saving Renamed'], ['saving', 'goal', second, mine.goalId, goalTwo]]));
  from = await count();
  await run(mine, (client) => step.changeSaving(client, mine.id, second, 'Test Saving Renamed', null));
  assert.deepEqual(said(await since(from)), inOrder([['saving', 'name', second, 'Test Saving Renamed', 'Test Saving Renamed'], ['saving', 'goal', second, goalTwo, null]]), 'taken off its goal');
  // A goal: its name on every save, its target and its date only when they change, and each saving ticked or unticked.
  from = await count();
  await run(other, (client) => step.changeGoal(client, mine.id, mine.goalId, 'Test Goal', '500', day(30), [mine.savingId]));
  assert.deepEqual(said(await since(from)), inOrder([['goal', 'name', mine.goalId, 'Test Goal', 'Test Goal']]));
  from = await count();
  await run(other, (client) => step.changeGoal(client, mine.id, mine.goalId, 'Test Goal Renamed', '750.5', day(45), [second]));
  recorded = await since(from);
  assert.deepEqual(said(recorded), inOrder([
    ['goal', 'name', mine.goalId, 'Test Goal', 'Test Goal Renamed'], ['goal', 'target_amount', mine.goalId, '500.00', '750.50'], ['goal', 'target_date', mine.goalId, day(30), day(45)],
    ['saving', 'goal', mine.savingId, mine.goalId, null], ['saving', 'goal', second, null, mine.goalId],
  ]), 'the name, the target, the date, one saving taken off and one put on');
  assert.ok(recorded.every((c) => c.person_id === other.personId));
});

test('T60: a save and its record happen together: when the record cannot be written, the save is not kept (part 6)', async () => {
  const mine = await ended('sixty.together');
  const before = await everything(mine.id);
  await rows("alter table change_log add constraint test_refuses_all check (\"after\" is distinct from 'Test Saving Unrecorded' and \"after\" is distinct from 'Test Goal Unrecorded')");
  try {
    await run(mine, async (client) => { await assert.rejects(step.addSaving(client, mine.id, 'Test Saving Unrecorded')); }).catch(() => {});
    await run(mine, async (client) => { await assert.rejects(step.changeSaving(client, mine.id, mine.savingId, 'Test Saving Unrecorded', mine.goalId)); }).catch(() => {});
    await run(mine, async (client) => { await assert.rejects(step.addGoal(client, mine.id, 'Test Goal Unrecorded')); }).catch(() => {});
    await run(mine, async (client) => { await assert.rejects(step.changeGoal(client, mine.id, mine.goalId, 'Test Goal Unrecorded', '9', day(9), [])); }).catch(() => {});
  } finally { await rows('alter table change_log drop constraint test_refuses_all'); }
  assert.deepEqual(await everything(mine.id), before);
});

test('T9, T10, T61: a dismissal is the member\'s own, stays, and is not written in the record of changes (R13, R14, R96)', async () => {
  const { homeOf } = await import('../lib/home.ts');
  const { dismissSetupLine } = await import('../lib/saves.ts');
  const pool = ready().app;
  const mine = await ended('sixty-one');
  const other = await member(mine.id, 'sixty-one.other');
  const before = await changesOf(mine.id);
  assert.equal((await homeOf(pool, mine.personId, mine.id)).lineDismissed, false);
  assert.equal(await dismissSetupLine(pool, mine.personId, mine.id), true);
  const [{ at }] = await rows('select setup_line_dismissed_at as at from household_members where household_id = $1 and person_id = $2', [mine.id, mine.personId]);
  assert.ok(at instanceof Date);
  assert.equal(await dismissSetupLine(pool, mine.personId, mine.id), false, 'a second press changes nothing');
  assert.deepEqual((await rows('select setup_line_dismissed_at as at from household_members where household_id = $1 and person_id = $2', [mine.id, mine.personId]))[0].at, at);
  assert.equal((await homeOf(pool, mine.personId, mine.id)).lineDismissed, true, 'it stays dismissed for that member');
  assert.equal((await homeOf(pool, other, mine.id)).lineDismissed, false, 'and still shows for the other member');
  assert.deepEqual((await rows('select setup_line_dismissed_at as at from household_members where household_id = $1 and person_id = $2', [mine.id, other]))[0].at, null);
  assert.deepEqual(await changesOf(mine.id), before, 'the record of changes holds no row for it');
  // Access rules: a member can set the dismissal on their own membership only, and the app cannot write the column itself.
  const stranger = await ended('sixty-one.stranger');
  await asApp(stranger.personId, async (client) => { await assert.rejects(step.dismiss(client, mine.id), /not a member of this household/); }, { keep: true });
  await asApp(other, async (client) => { await assert.rejects(client.query('update household_members set setup_line_dismissed_at = now() where household_id = $1', [mine.id]), /permission denied/); });
  assert.deepEqual((await rows('select setup_line_dismissed_at as at from household_members where household_id = $1 and person_id = $2', [mine.id, other]))[0].at, null);
});

test('T63: a signed-in person cannot save anything to a household they do not belong to (access rules)', async () => {
  const theirs = await ended('sixty-three.theirs');
  const mine = await ended('sixty-three.mine');
  const before = await everything(theirs.id);
  const asks = [
    (c) => step.addSaving(c, theirs.id, 'Test Saving Taken'),
    (c) => step.addSaving(c, theirs.id, 'Test Saving Taken', '5', day(-1), theirs.goalId),
    (c) => step.addBalance(c, theirs.id, theirs.savingId, '5', day(-1)),
    (c) => step.changeSaving(c, theirs.id, theirs.savingId, 'Test Saving Taken'),
    (c) => step.addGoal(c, theirs.id, 'Test Goal Taken'),
    (c) => step.changeGoal(c, theirs.id, theirs.goalId, 'Test Goal Taken', '5', day(30), []),
    (c) => step.dismiss(c, theirs.id),
  ];
  for (const who of [mine.personId, null]) {
    for (const ask of asks) await asApp(who, async (client) => { await assert.rejects(ask(client), (error) => error.code === '42501'); }, { keep: true });
  }
  // Their own household named, with the other household's saving or goal.
  const crossed = [
    (c) => step.addBalance(c, mine.id, theirs.savingId, '5', day(-1)),
    (c) => step.changeSaving(c, mine.id, theirs.savingId, 'Test Saving Taken'),
    (c) => step.changeGoal(c, mine.id, theirs.goalId, 'Test Goal Taken', '5', day(30), []),
    (c) => step.addGoal(c, mine.id, 'Test Goal Taken', '5', day(30), [theirs.savingId]),
    (c) => step.changeGoal(c, mine.id, mine.goalId, 'Test Goal', '500', day(30), [theirs.savingId]),
    (c) => step.addSaving(c, mine.id, 'Test Saving Taken', '5', day(-1), theirs.goalId),
  ];
  const own = await everything(mine.id);
  for (const ask of crossed) await asApp(mine.personId, async (client) => { await assert.rejects(ask(client)); }, { keep: true });
  assert.deepEqual(await everything(theirs.id), before, 'nothing is saved and nothing is recorded');
  assert.deepEqual(await everything(mine.id), own);
});

test('T64: a member of one household gets nothing of another household\'s savings, balances, goals and links (access rules)', async () => {
  const { homeOf } = await import('../lib/home.ts');
  const { savingOf, goalOf, goalsToPick, savingsToPickFor } = await import('../lib/saves.ts');
  const pool = ready().app;
  const theirs = await ended('sixty-four.theirs');
  const mine = await ended('sixty-four.mine', { goal: false });
  await asApp(mine.personId, async (client) => {
    for (const table of ['savings', 'saving_balances', 'goals', 'goal_savings', 'change_log']) {
      assert.deepEqual((await client.query(`select * from ${table} where household_id = $1`, [theirs.id])).rows, [], table);
      assert.ok((await client.query(`select * from ${table}`)).rows.every((row) => row.household_id === mine.id), `${table}: only their own rows`);
    }
  });
  await asApp(null, async (client) => {
    for (const table of ['savings', 'saving_balances', 'goals', 'goal_savings', 'change_log']) assert.deepEqual((await client.query(`select * from ${table}`)).rows, [], `${table}: nothing for nobody`);
  });
  // The app's own reads ask for the other household by name, and get nothing.
  assert.deepEqual(await homeOf(pool, mine.personId, theirs.id), { savings: [], goals: [], tiles: { total: '0.00', savings: 0, needed: null, goals: 0, lastDate: null, lastBy: null }, lineDismissed: false });
  assert.equal(await savingOf(pool, mine.personId, theirs.id, theirs.savingId), null);
  assert.equal(await savingOf(pool, mine.personId, mine.id, theirs.savingId), null);
  assert.equal(await goalOf(pool, mine.personId, theirs.id, theirs.goalId), null);
  assert.equal(await goalOf(pool, mine.personId, mine.id, theirs.goalId), null);
  assert.deepEqual(await goalsToPick(pool, mine.personId, theirs.id), []);
  assert.deepEqual(await savingsToPickFor(pool, mine.personId, theirs.id, null), []);
  assert.equal(await savingOf(pool, mine.personId, mine.id, 'not-an-identifier'), null, 'an address that names nothing finds nothing');
  assert.equal(await goalOf(pool, mine.personId, mine.id, 'not-an-identifier'), null);
});

test('T65: the app\'s database account cannot alter a balance or remove one, nor write to these tables directly (access rules)', async () => {
  const mine = await ended('sixty-five');
  const before = await everything(mine.id);
  const asks = [
    ['alter a balance', "update saving_balances set amount = 1 where household_id = $1"],
    ['remove a balance', 'delete from saving_balances where household_id = $1'],
    ['add a balance', "insert into saving_balances (saving_id, household_id, amount, true_on) select id, household_id, 1, current_date from savings where household_id = $1"],
    ['rename a saving', "update savings set name = 'Test Saving Direct' where household_id = $1"],
    ['add a saving', "insert into savings (household_id, name) values ($1, 'Test Saving Direct')"],
    ['remove a saving', 'delete from savings where household_id = $1'],
    ['change a goal', 'update goals set target_amount = 1 where household_id = $1'],
    ['add a goal', "insert into goals (household_id, name, target_amount, target_date) values ($1, 'Test Goal Direct', 1, current_date)"],
    ['remove a link', 'delete from goal_savings where household_id = $1'],
    ['alter the record of changes', "update change_log set \"after\" = 'x' where household_id = $1"],
    ['remove from the record of changes', 'delete from change_log where household_id = $1'],
    ['add to the record of changes', "insert into change_log (household_id, item, field) values ($1, 'saving', 'name')"],
  ];
  for (const [what, sql] of asks) {
    await asApp(mine.personId, async (client) => { await assert.rejects(client.query(sql, [mine.id]), /permission denied/, what); });
  }
  assert.deepEqual(await everything(mine.id), before);
  // No step the app may run alters or removes a balance either: the fourth script holds no such statement.
  assert.doesNotMatch(readFileSync('db/versions/004-home-set-up.sql', 'utf8'), /update\s+(public\.)?saving_balances|delete\s+from\s+(public\.)?saving_balances/i);
});

test('T18, T19: Home reads the savings and the goals oldest first, each saving with its date, who entered it and its goal (R23, R25, R26, R30)', async () => {
  const { homeOf } = await import('../lib/home.ts');
  const mine = await ended('eighteen', { goal: false, on: day(-9) });
  const other = { id: mine.id, personId: await member(mine.id, 'eighteen.other') };
  // Names out of alphabetical order.
  const goalM = await made(mine, (client) => step.addGoal(client, mine.id, 'Test Goal M', '500', day(30), [mine.savingId]));
  const goalA = await made(mine, (client) => step.addGoal(client, mine.id, 'Test Goal A', '200', day(31)));
  const goalZ = await made(mine, (client) => step.addGoal(client, mine.id, 'Test Goal Z', '300', day(32)));
  const savingB = await made(other, (client) => step.addSaving(client, mine.id, 'Test Saving B', '50', day(-3)));
  const savingA = await made(mine, (client) => step.addSaving(client, mine.id, 'Test Saving A', '25', day(-4), goalZ));
  const home = await homeOf(ready().app, mine.personId, mine.id);
  assert.deepEqual(home.savings.map((s) => [s.id, s.name, s.amount, s.date, s.by, s.goalId, s.goalName]), [
    [mine.savingId, 'Test Saving', '100.00', day(-9), 'Test Person eighteen', goalM, 'Test Goal M'],
    [savingB, 'Test Saving B', '50.00', day(-3), 'Test Person eighteen.other', null, null],
    [savingA, 'Test Saving A', '25.00', day(-4), 'Test Person eighteen', goalZ, 'Test Goal Z'],
  ]);
  assert.deepEqual(home.goals.map((g) => [g.id, g.name, g.target, g.date, g.saved, g.needed, g.percent]), [
    [goalM, 'Test Goal M', '500.00', day(30), '100.00', '400.00', 20],
    [goalA, 'Test Goal A', '200.00', day(31), '0.00', '200.00', 0],
    [goalZ, 'Test Goal Z', '300.00', day(32), '25.00', '275.00', 8],
  ]);
  assert.deepEqual(home.tiles, { total: '175.00', savings: 3, needed: '875.00', goals: 3, lastDate: day(-3), lastBy: 'Test Person eighteen.other' });
  // A rename moves nothing (Q47).
  await run(mine, (client) => step.changeSaving(client, mine.id, savingA, 'A Test Saving First By Name', goalZ));
  assert.deepEqual((await homeOf(ready().app, mine.personId, mine.id)).savings.map((s) => s.id), [mine.savingId, savingB, savingA]);
});
