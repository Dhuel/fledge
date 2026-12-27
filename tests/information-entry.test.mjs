// The first saving, the first goal and the end of setup, below the screens: the database rules and the app's own checks.
// These are acceptance tests from 02_Specification/information-entry.md, part 4. Each name starts with its number there.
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
  const [{ id }] = await rows('insert into people (name, email, email_verified) values ($1, $2, true) returning id', [`Test Person ${key}`, `entry.${key}@test.example`]);
  await rows('insert into household_members (household_id, person_id) values ($1, $2)', [householdId, id]);
  return id;
}

// A household with a name and one member. The name is left out for a household that has not finished step 1.
async function household(key, { named = true } = {}) {
  const [{ id }] = await rows('insert into households (name) values ($1) returning id', [named ? `Test Household ${key}` : null]);
  return { id, personId: await member(id, key) };
}

const addSaving = (client, householdId, name = 'Test Saving', amount = '100', on = day(-1)) => client.query('select add_first_saving($1, $2, $3::numeric, $4::date) as made', [householdId, name, amount, on]);
const changeSaving = (client, householdId, name, amount, on) => client.query('select change_first_saving($1, $2, $3::numeric, $4::date) as added', [householdId, name, amount, on]);
const setGoal = (client, householdId, name = 'Test Goal', target = '500', on = day(30), savings = []) => client.query('select set_first_goal($1, $2, $3::numeric, $4::date, $5::uuid[]) as made', [householdId, name, target, on, savings]);
const skipGoal = (client, householdId) => client.query('select skip_first_goal($1) as ended', [householdId]);

// A household that has finished step 2, through the step the app runs.
async function withSaving(key, amount = '100', on = day(-1)) {
  const mine = await household(key);
  const made = await asApp(mine.personId, (client) => addSaving(client, mine.id, 'Test Saving', amount, on), { keep: true });
  return { ...mine, savingId: made.rows[0].made };
}

const savingsOf = (id) => rows('select * from savings where household_id = $1 order by created_at, id', [id]);
const balancesOf = (id) => rows('select id, saving_id, amount::text as amount, true_on::text as true_on, entered_by, entered_at from saving_balances where household_id = $1 order by entered_at, id', [id]);
const goalsOf = (id) => rows('select id, name, target_amount::text as target_amount, target_date::text as target_date from goals where household_id = $1 order by created_at, id', [id]);
const linksOf = (id) => rows('select goal_id, saving_id from goal_savings where household_id = $1', [id]);
const changesOf = (id) => rows('select * from change_log where household_id = $1 order by changed_at, id', [id]);
const endedOf = async (id) => (await rows('select setup_ended_at from households where id = $1', [id]))[0].setup_ended_at;
const columnsOf = async (table) => (await rows("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position", [table])).map((r) => r.column_name);

test('the third versioned script adds the four tables and the columns, and the first two scripts are not edited (part 6)', async () => {
  const { versionFiles } = await import('../scripts/db-apply.mjs');
  assert.deepEqual(versionFiles().slice(0, 3), ['001-sign-in.sql', '002-home-first-visit.sql', '003-information-entry.sql']);
  const tables = (await rows("select table_name from information_schema.tables where table_schema = 'public' order by 1")).map((r) => r.table_name);
  for (const table of ['savings', 'saving_balances', 'goals', 'goal_savings']) assert.ok(tables.includes(table), `${table} is made`);
  // The columns of part 6. created_at on a saving and a goal is the column Home once set up orders its rows by.
  assert.deepEqual(await columnsOf('savings'), ['id', 'household_id', 'name', 'closed_at', 'created_at']);
  assert.deepEqual(await columnsOf('saving_balances'), ['id', 'saving_id', 'household_id', 'amount', 'true_on', 'entered_by', 'entered_at']);
  assert.deepEqual(await columnsOf('goals'), ['id', 'household_id', 'name', 'target_amount', 'target_date', 'created_at']);
  assert.deepEqual(await columnsOf('goal_savings'), ['goal_id', 'saving_id', 'household_id']);
  assert.ok((await columnsOf('households')).includes('setup_ended_at'), 'the household holds the date setup ended');
  assert.ok((await columnsOf('household_members')).includes('setup_line_dismissed_at'), 'the column Home once set up needs');
  assert.deepEqual((await columnsOf('change_log')).slice(0, 8), ['id', 'household_id', 'person_id', 'changed_at', 'item', 'field', 'before', 'after'], 'the record of changes keeps its columns');
  const amount = (await rows("select numeric_precision, numeric_scale from information_schema.columns where table_name = 'saving_balances' and column_name = 'amount'"))[0];
  assert.deepEqual([amount.numeric_precision, amount.numeric_scale], [11, 2], 'an exact decimal with two places (R59)');
  for (const file of ['001-sign-in.sql', '002-home-first-visit.sql']) {
    assert.doesNotMatch(readFileSync(`db/versions/${file}`, 'utf8'), /saving_balances|goal_savings|setup_ended_at|add_first_saving/, `${file} is as it was`);
  }
});

test('T18: the database refuses an empty name, an amount below zero and a date in the future (R52)', async () => {
  const mine = await household('eighteen');
  const refusedSavings = [
    ['an empty name', ['', '100', day(-1)]],
    ['a name of spaces', ['   ', '100', day(-1)]],
    ['no name', [null, '100', day(-1)]],
    ['a name of 61 characters', ['x'.repeat(61), '100', day(-1)]],
    ['an amount below zero', ['Test Saving', '-5', day(-1)]],
    ['an amount with three places', ['Test Saving', '1.999', day(-1)]],
    ['an amount of 1 billion', ['Test Saving', '1000000000', day(-1)]],
    ['no amount', ['Test Saving', null, day(-1)]],
    ['a date two days ahead', ['Test Saving', '100', day(2)]],
    ['a date in 1899', ['Test Saving', '100', '1899-12-31']],
    ['no date', ['Test Saving', '100', null]],
  ];
  for (const [what, [name, amount, on]] of refusedSavings) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(addSaving(client, mine.id, name, amount, on), (error) => error.code === '23514', `refused: ${what}`);
    }, { keep: true });
  }
  assert.deepEqual(await savingsOf(mine.id), [], 'no saving was stored');
  assert.deepEqual(await balancesOf(mine.id), [], 'and no balance');
  assert.deepEqual(await changesOf(mine.id), [], 'and nothing was recorded');

  // The rules are on the tables themselves, so they hold for every way in, the owner's account included.
  const [{ id: savingId }] = await rows("insert into savings (household_id, name) values ($1, 'Test Saving') returning id", [mine.id]);
  await assert.rejects(rows("insert into savings (household_id, name) values ($1, '  ')", [mine.id]), /savings_name_not_empty/);
  await assert.rejects(rows('insert into savings (household_id, name) values ($1, $2)', [mine.id, 'x'.repeat(61)]), /savings_name_length/);
  const balance = 'insert into saving_balances (saving_id, household_id, amount, true_on) values ($1, $2, $3, $4)';
  await assert.rejects(rows(balance, [savingId, mine.id, '-0.01', day(-1)]), /saving_balances_amount_range/);
  await assert.rejects(rows(balance, [savingId, mine.id, '1000000000', day(-1)]), /saving_balances_amount_range|overflow/);
  await assert.rejects(rows(balance, [savingId, mine.id, '100', day(2)]), /saving_balances_true_on_range/);
  await assert.rejects(rows(balance, [savingId, mine.id, '100', '1899-12-31']), /saving_balances_true_on_range/);
  await rows(balance, [savingId, mine.id, '999999999.99', day(1)]);
  await rows(balance, [savingId, mine.id, '0', day(0)]);

  // The goal's own values: an empty name and a target of zero.
  for (const [what, [name, target]] of [['an empty goal name', ['', '500']], ['a goal name of 61 characters', ['x'.repeat(61), '500']], ['a target of zero', ['Test Goal', '0']], ['a target below zero', ['Test Goal', '-1']], ['a target of 1 billion', ['Test Goal', '1000000000']], ['a target with three places', ['Test Goal', '0.001']]]) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(setGoal(client, mine.id, name, target), (error) => error.code === '23514', `refused: ${what}`);
    }, { keep: true });
  }
  assert.deepEqual(await goalsOf(mine.id), [], 'no goal was stored');
  assert.equal(await endedOf(mine.id), null, 'and setup has not ended');
});

test('T10: the database stores an amount exactly, with two places (R18, R20, R59)', async () => {
  for (const [sent, stored] of [['1250', '1250.00'], ['1250.5', '1250.50'], ['1250.50', '1250.50'], ['0', '0.00'], ['999999999.99', '999999999.99'], ['0.10', '0.10']]) {
    const mine = await withSaving(`ten-${sent.replace(/\D/g, '-')}`, sent);
    assert.deepEqual((await balancesOf(mine.id)).map((b) => b.amount), [stored], sent);
  }
});

test('T15: the database takes today and tomorrow as the date, for a time zone ahead of its clock (R23)', async () => {
  for (const offset of [0, 1]) {
    const mine = await withSaving(`fifteen-${offset}`, '100', day(offset));
    assert.deepEqual((await balancesOf(mine.id)).map((b) => b.true_on), [day(offset)]);
  }
});

test('T6, T41: a first saving is one saving with one balance, which names who entered it and when (R14, R56, R57)', async () => {
  const started = new Date(Date.now() - 1000);
  const mine = await withSaving('six', '1250.5', day(-3));
  const savings = await savingsOf(mine.id);
  assert.deepEqual(savings.map((s) => [s.id, s.name, s.closed_at]), [[mine.savingId, 'Test Saving', null]]);
  const balances = await balancesOf(mine.id);
  assert.deepEqual(balances.map((b) => [b.saving_id, b.amount, b.true_on, b.entered_by]), [[mine.savingId, '1250.50', day(-3), mine.personId]]);
  assert.ok(balances[0].entered_at >= started && balances[0].entered_at <= new Date(Date.now() + 1000), 'the balance has the time it was entered');
  assert.deepEqual((await changesOf(mine.id)).map((c) => [c.person_id, c.item, c.field, c.before, c.after]), [[mine.personId, 'saving', 'name', null, 'Test Saving']]);
});

test('T9: the database removes the spaces around the name of a saving and of a goal itself (R16, R41)', async () => {
  const mine = await household('nine');
  await asApp(mine.personId, (client) => addSaving(client, mine.id, '  Test  Saving  Spaces  '), { keep: true });
  assert.deepEqual((await savingsOf(mine.id)).map((s) => s.name), ['Test  Saving  Spaces']);
  await asApp(mine.personId, (client) => setGoal(client, mine.id, '  Test  Goal  Spaces  '), { keep: true });
  assert.deepEqual((await goalsOf(mine.id)).map((g) => g.name), ['Test  Goal  Spaces']);
});

test('T22: a second save as new adds nothing, and a household with no name is refused (R24, R4)', async () => {
  const mine = await withSaving('twenty-two');
  const again = await asApp(mine.personId, (client) => addSaving(client, mine.id, 'Test Saving Two', '50'), { keep: true });
  assert.equal(again.rows[0].made, null, 'the step answers that nothing was added');
  assert.equal((await savingsOf(mine.id)).length, 1, 'no second saving exists');
  assert.equal((await balancesOf(mine.id)).length, 1);
  assert.equal((await changesOf(mine.id)).length, 1, 'and nothing more was recorded');
  const unnamed = await household('twenty-two-unnamed', { named: false });
  await asApp(unnamed.personId, async (client) => {
    await assert.rejects(addSaving(client, unnamed.id), /step 1 is not finished/);
  }, { keep: true });
  await asApp(unnamed.personId, async (client) => {
    await assert.rejects(setGoal(client, unnamed.id), /step 2 is not finished/);
  }, { keep: true });
  await asApp(unnamed.personId, async (client) => {
    await assert.rejects(skipGoal(client, unnamed.id), /step 2 is not finished/);
  }, { keep: true });
  assert.deepEqual(await savingsOf(unnamed.id), []);
  assert.equal(await endedOf(unnamed.id), null);
});

test('T24: the current amount is the balance with the latest date, then the one entered last (R26)', async () => {
  const { firstSavingOf } = await import('../lib/entries.ts');
  const pool = ready().app;
  const mine = await withSaving('twenty-four', '100', day(-10));
  const add = 'insert into saving_balances (saving_id, household_id, amount, true_on, entered_at) values ($1, $2, $3, $4, $5)';
  // A balance entered later, but true on an earlier date, is not the current one.
  await rows(add, [mine.savingId, mine.id, '50', day(-20), new Date(Date.now() + 60000)]);
  assert.deepEqual(await firstSavingOf(pool, mine.personId, mine.id), { name: 'Test Saving', amount: '100.00', date: day(-10) });
  await rows(add, [mine.savingId, mine.id, '200', day(-5), new Date(Date.now() + 120000)]);
  assert.deepEqual(await firstSavingOf(pool, mine.personId, mine.id), { name: 'Test Saving', amount: '200.00', date: day(-5) }, 'the later date');
  // Two on one date: the one entered last, whatever order the rows were written in.
  await rows(add, [mine.savingId, mine.id, '400', day(-2), new Date(Date.now() + 240000)]);
  await rows(add, [mine.savingId, mine.id, '300', day(-2), new Date(Date.now() + 180000)]);
  assert.deepEqual(await firstSavingOf(pool, mine.personId, mine.id), { name: 'Test Saving', amount: '400.00', date: day(-2) }, 'the one entered last');
  assert.equal(await firstSavingOf(pool, randomUUID(), mine.id), null, 'a person outside the household is given nothing');
});

test('T25, T26: a change of name keeps every balance, and a changed amount or date adds one and alters none (R28, R29, R30)', async () => {
  const mine = await withSaving('twenty-five', '100', day(-4));
  const first = (await balancesOf(mine.id))[0];
  const renamed = await asApp(mine.personId, (client) => changeSaving(client, mine.id, 'Test Saving Renamed', '100.00', day(-4)), { keep: true });
  assert.equal(renamed.rows[0].added, false, 'the same amount and date add no balance');
  assert.deepEqual((await savingsOf(mine.id)).map((s) => [s.id, s.name]), [[mine.savingId, 'Test Saving Renamed']]);
  assert.deepEqual(await balancesOf(mine.id), [first], 'the one balance is as it was');

  const amount = await asApp(mine.personId, (client) => changeSaving(client, mine.id, 'Test Saving Renamed', '150', day(-4)), { keep: true });
  assert.equal(amount.rows[0].added, true);
  const dated = await asApp(mine.personId, (client) => changeSaving(client, mine.id, 'Test Saving Renamed', '150', day(-1)), { keep: true });
  assert.equal(dated.rows[0].added, true);
  const balances = await balancesOf(mine.id);
  assert.deepEqual(balances.map((b) => [b.amount, b.true_on]), [['100.00', day(-4)], ['150.00', day(-4)], ['150.00', day(-1)]]);
  assert.deepEqual(balances[0], first, 'the first balance is unaltered');
  // R30 and R57: every save of a name is recorded, even an unchanged one.
  assert.deepEqual((await changesOf(mine.id)).map((c) => [c.item, c.field, c.before, c.after]), [
    ['saving', 'name', null, 'Test Saving'],
    ['saving', 'name', 'Test Saving', 'Test Saving Renamed'],
    ['saving', 'name', 'Test Saving Renamed', 'Test Saving Renamed'],
    ['saving', 'name', 'Test Saving Renamed', 'Test Saving Renamed'],
  ]);
});

test('T29, T30: a goal is saved with its ticked savings or with none, and setup ends in the same step (R35, R38, R45)', async () => {
  const started = new Date(Date.now() - 1000);
  const ticked = await withSaving('twenty-nine');
  const made = await asApp(ticked.personId, (client) => setGoal(client, ticked.id, 'Test Goal', '500', day(30), [ticked.savingId, ticked.savingId]), { keep: true });
  const goalId = made.rows[0].made;
  assert.deepEqual(await goalsOf(ticked.id), [{ id: goalId, name: 'Test Goal', target_amount: '500.00', target_date: day(30) }]);
  assert.deepEqual(await linksOf(ticked.id), [{ goal_id: goalId, saving_id: ticked.savingId }], 'the saving counts toward it, once');
  const ended = await endedOf(ticked.id);
  assert.ok(ended >= started && ended <= new Date(Date.now() + 1000), 'the household holds the date setup ended');
  assert.deepEqual((await changesOf(ticked.id)).slice(1).map((c) => [c.person_id, c.item, c.field, c.before, c.after]), [[ticked.personId, 'goal', 'name', null, 'Test Goal']]);

  const plain = await withSaving('thirty');
  await asApp(plain.personId, (client) => setGoal(client, plain.id, 'Test Goal', '0.01', day(1), null), { keep: true });
  assert.equal((await goalsOf(plain.id)).length, 1);
  assert.deepEqual(await linksOf(plain.id), [], 'a goal may be saved with no saving');
  assert.notEqual(await endedOf(plain.id), null);
});

test('T31, T42: a skip saves no goal, ends setup, and is recorded with the person and the time (R39, R45, R57)', async () => {
  const started = new Date(Date.now() - 1000);
  const mine = await withSaving('thirty-one');
  const skipped = await asApp(mine.personId, (client) => skipGoal(client, mine.id), { keep: true });
  assert.equal(skipped.rows[0].ended, true);
  assert.deepEqual(await goalsOf(mine.id), []);
  assert.notEqual(await endedOf(mine.id), null);
  const skip = (await changesOf(mine.id)).at(-1);
  assert.deepEqual([skip.person_id, skip.item, skip.field, skip.before, skip.after], [mine.personId, 'setup', 'ended', null, 'goal skipped']);
  assert.ok(skip.changed_at >= started && skip.changed_at <= new Date(Date.now() + 1000));
});

test('T38: the date setup ended is set once, and removing the goal does not clear it (R46)', async () => {
  const mine = await withSaving('thirty-eight');
  await asApp(mine.personId, (client) => setGoal(client, mine.id, 'Test Goal', '500', day(30), [mine.savingId]), { keep: true });
  const ended = await endedOf(mine.id);
  const records = (await changesOf(mine.id)).length;
  // A second finish and a second skip change nothing.
  const again = await asApp(mine.personId, (client) => setGoal(client, mine.id, 'Test Goal Two'), { keep: true });
  assert.equal(again.rows[0].made, null);
  const skipped = await asApp(mine.personId, (client) => skipGoal(client, mine.id), { keep: true });
  assert.equal(skipped.rows[0].ended, false);
  assert.equal((await goalsOf(mine.id)).length, 1, 'no second goal');
  assert.deepEqual(await endedOf(mine.id), ended, 'the date is as it was');
  assert.equal((await changesOf(mine.id)).length, records, 'and nothing more was recorded');
  // The first saving is no longer changed through the setup step.
  await asApp(mine.personId, async (client) => {
    await assert.rejects(changeSaving(client, mine.id, 'Test Saving Late', '100', day(-1)), /setup has ended/);
  }, { keep: true });
  await rows('delete from goals where household_id = $1', [mine.id]);
  assert.deepEqual(await linksOf(mine.id), [], 'the goal went with its links');
  assert.deepEqual(await endedOf(mine.id), ended, 'setup has still ended');
  const { setupOf } = await import('../lib/households.ts');
  assert.equal((await setupOf(ready().app, mine.personId)).ended, true);
});

test('T35: the database refuses a second goal for one saving, and a saving of another household (R36)', async () => {
  const mine = await withSaving('thirty-five');
  await asApp(mine.personId, (client) => setGoal(client, mine.id, 'Test Goal', '500', day(30), [mine.savingId]), { keep: true });
  const [{ id: second }] = await rows("insert into goals (household_id, name, target_amount, target_date) values ($1, 'Test Goal Two', 200, $2) returning id", [mine.id, day(60)]);
  await assert.rejects(rows('insert into goal_savings (goal_id, saving_id, household_id) values ($1, $2, $3)', [second, mine.savingId, mine.id]), /goal_savings_pkey/, 'the owner\'s account is refused too');
  assert.equal((await linksOf(mine.id)).length, 1);

  // Through the step the app runs: the saving already has a goal, so nothing of the save is stored.
  const taken = await household('thirty-five-taken');
  const [{ id: savingId }] = await rows("insert into savings (household_id, name) values ($1, 'Test Saving') returning id", [taken.id]);
  const [{ id: goalId }] = await rows("insert into goals (household_id, name, target_amount, target_date) values ($1, 'Test Goal', 500, $2) returning id", [taken.id, day(30)]);
  await rows('insert into goal_savings (goal_id, saving_id, household_id) values ($1, $2, $3)', [goalId, savingId, taken.id]);
  await asApp(taken.personId, async (client) => {
    await assert.rejects(setGoal(client, taken.id, 'Test Goal Two', '200', day(60), [savingId]), (error) => error.code === '23505' && error.constraint === 'goal_savings_pkey');
  }, { keep: true });
  assert.equal((await goalsOf(taken.id)).length, 1, 'the second goal was not stored');
  assert.equal(await endedOf(taken.id), null, 'and setup did not end');

  // A saving of another household cannot count toward a goal, whatever is sent.
  const other = await withSaving('thirty-five-other');
  const free = await withSaving('thirty-five-free');
  await asApp(free.personId, async (client) => {
    await assert.rejects(setGoal(client, free.id, 'Test Goal', '500', day(30), [other.savingId]), (error) => error.code === '23503');
  }, { keep: true });
  assert.deepEqual(await goalsOf(free.id), []);
  assert.deepEqual(await linksOf(other.id), []);
  await assert.rejects(rows('insert into goal_savings (goal_id, saving_id, household_id) values ($1, $2, $3)', [goalId, other.savingId, taken.id]), /goal_savings_saving_fkey/);
});

test('T40: two members each make a save, and each is recorded under the member who made it (R55, R57)', async () => {
  const mine = await household('forty');
  const second = await member(mine.id, 'forty-second');
  await asApp(mine.personId, (client) => addSaving(client, mine.id), { keep: true });
  await asApp(second, (client) => changeSaving(client, mine.id, 'Test Saving', '120', day(-1)), { keep: true });
  await asApp(second, (client) => setGoal(client, mine.id), { keep: true });
  assert.deepEqual((await changesOf(mine.id)).map((c) => [c.person_id, c.item, c.after]), [[mine.personId, 'saving', 'Test Saving'], [second, 'saving', 'Test Saving'], [second, 'goal', 'Test Goal']]);
  assert.deepEqual((await balancesOf(mine.id)).map((b) => [b.amount, b.entered_by]), [['100.00', mine.personId], ['120.00', second]], 'each balance names who entered it');
});

test('T44: the database refuses every save for a household the person does not belong to (access rules)', async () => {
  const mine = await household('forty-four-mine');
  const theirs = await withSaving('forty-four-theirs');
  const before = { savings: await savingsOf(theirs.id), balances: await balancesOf(theirs.id), changes: await changesOf(theirs.id) };
  const empty = await household('forty-four-empty');
  for (const who of [mine.personId, null, randomUUID()]) {
    for (const [what, step] of [
      ['add a saving', (client) => addSaving(client, empty.id)],
      ['change the saving', (client) => changeSaving(client, theirs.id, 'Test Saving Taken', '1', day(-1))],
      ['set the goal', (client) => setGoal(client, theirs.id)],
      ['skip the goal', (client) => skipGoal(client, theirs.id)],
    ]) {
      await asApp(who, async (client) => {
        await assert.rejects(step(client), /not a member|permission denied/, `${what}, as ${who ?? 'nobody'}`);
      }, { keep: true });
    }
  }
  assert.deepEqual({ savings: await savingsOf(theirs.id), balances: await balancesOf(theirs.id), changes: await changesOf(theirs.id) }, before, 'nothing was saved and nothing was recorded');
  assert.deepEqual(await goalsOf(theirs.id), []);
  assert.equal(await endedOf(theirs.id), null);
  assert.deepEqual(await savingsOf(empty.id), []);
  assert.deepEqual(await changesOf(empty.id), []);
});

test('T45: a member of one household gets nothing of another household\'s savings, balances, goals and links (access rules)', async () => {
  const mine = await withSaving('forty-five-mine');
  const theirs = await withSaving('forty-five-theirs');
  await asApp(mine.personId, (client) => setGoal(client, mine.id, 'Test Goal Mine', '500', day(30), [mine.savingId]), { keep: true });
  await asApp(theirs.personId, (client) => setGoal(client, theirs.id, 'Test Goal Theirs', '500', day(30), [theirs.savingId]), { keep: true });
  await asApp(mine.personId, async (client) => {
    for (const table of ['savings', 'saving_balances', 'goals', 'goal_savings']) {
      assert.deepEqual((await client.query(`select * from ${table} where household_id = $1`, [theirs.id])).rows, [], `${table}: asking for the other household by its identifier`);
      const all = (await client.query(`select household_id from ${table}`)).rows;
      assert.deepEqual(all, [{ household_id: mine.id }], `${table}: asking for every row returns their own only`);
    }
    assert.deepEqual((await client.query('select id from households')).rows, [{ id: mine.id }]);
  });
  for (const who of [null, randomUUID()]) {
    await asApp(who, async (client) => {
      for (const table of ['savings', 'saving_balances', 'goals', 'goal_savings']) assert.deepEqual((await client.query(`select * from ${table}`)).rows, [], `${table}: nothing for a person in no household`);
    });
  }
  await asApp(mine.personId, async (client) => {
    await client.query('set local row_security = off');
    await assert.rejects(client.query('select * from saving_balances'), /row-level security/, 'asking to skip the rules is refused, not obeyed');
  });
});

test('T46: the app\'s database account cannot alter or remove a balance, or write to the four tables directly (access rules)', async () => {
  const mine = await withSaving('forty-six');
  await asApp(mine.personId, (client) => setGoal(client, mine.id, 'Test Goal', '500', day(30), [mine.savingId]), { keep: true });
  const before = { savings: await savingsOf(mine.id), balances: await balancesOf(mine.id), goals: await goalsOf(mine.id), links: await linksOf(mine.id), ended: await endedOf(mine.id) };
  const attempts = [
    'update saving_balances set amount = 1',
    'delete from saving_balances',
    'truncate saving_balances',
    `insert into saving_balances (saving_id, household_id, amount, true_on) values ('${mine.savingId}', '${mine.id}', 1, '${day(-1)}')`,
    `insert into savings (household_id, name) values ('${mine.id}', 'Test Saving Direct')`,
    "update savings set name = 'Test Saving Direct'",
    'delete from savings',
    `insert into goals (household_id, name, target_amount, target_date) values ('${mine.id}', 'Test Goal Direct', 1, '${day(30)}')`,
    'update goals set target_amount = 1',
    'delete from goals',
    'delete from goal_savings',
    'update goal_savings set goal_id = goal_id',
    'update households set setup_ended_at = null',
    'update households set setup_ended_at = now()',
    'update household_members set setup_line_dismissed_at = now()',
    'alter table saving_balances disable row level security',
    'drop policy members_read_their_saving_balances on saving_balances',
    `select setup_member('${mine.id}')`,
  ];
  for (const attempt of attempts) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(client.query(attempt), /permission denied|must be owner/, attempt);
    });
  }
  assert.deepEqual({ savings: await savingsOf(mine.id), balances: await balancesOf(mine.id), goals: await goalsOf(mine.id), links: await linksOf(mine.id), ended: await endedOf(mine.id) }, before, 'every row is as it was');
});

test('a saving, its balance and its record are saved in one step, and so are a goal, its links and the end of setup (part 6)', async () => {
  const mine = await household('one-step');
  const refuseRecords = async (work) => {
    await rows('alter table change_log add constraint test_refuses_every_row check (false) not valid');
    try { await work(); } finally { await rows('alter table change_log drop constraint test_refuses_every_row'); }
  };
  await refuseRecords(() => asApp(mine.personId, async (client) => {
    await assert.rejects(addSaving(client, mine.id), /test_refuses_every_row/);
  }, { keep: true }));
  assert.deepEqual(await savingsOf(mine.id), [], 'no saving without its record');
  assert.deepEqual(await balancesOf(mine.id), []);
  const made = await asApp(mine.personId, (client) => addSaving(client, mine.id), { keep: true });
  await refuseRecords(() => asApp(mine.personId, async (client) => {
    await assert.rejects(setGoal(client, mine.id, 'Test Goal', '500', day(30), [made.rows[0].made]), /test_refuses_every_row/);
  }, { keep: true }));
  await refuseRecords(() => asApp(mine.personId, async (client) => {
    await assert.rejects(skipGoal(client, mine.id), /test_refuses_every_row/);
  }, { keep: true }));
  assert.deepEqual(await goalsOf(mine.id), [], 'no goal without its record');
  assert.deepEqual(await linksOf(mine.id), []);
  assert.equal(await endedOf(mine.id), null, 'and setup has not ended');
});

test('T10, T11, T12: the app\'s own check of an amount (R18, R19, R20, R59)', async () => {
  const { readAmount } = await import('../lib/entries.ts');
  for (const [typed, amount] of [['1250', '1250.00'], ['1250.5', '1250.50'], ['1,250.50', '1250.50'], ['0', '0.00'], ['  42  ', '42.00'], ['1250.', '1250.00'], ['007', '7.00'], ['000', '0.00'], ['999,999,999.99', '999999999.99'], ['999999999.99', '999999999.99'], ['0.10', '0.10']]) {
    assert.deepEqual(readAmount(typed), { amount }, typed);
  }
  for (const typed of ['', '   ', 'abc', '-5', '+5', '1.999', '.5', '1e3', '12,50', '1,2,5,0', ',250', '1,250,5', '1 250', '$5', '5$', '１２', '0x10', '1.2.3']) {
    assert.deepEqual(readAmount(typed), { problem: 'invalid' }, JSON.stringify(typed));
  }
  for (const typed of ['1000000000', '1,000,000,000', '1000000000.00', '99999999999999999999']) {
    assert.deepEqual(readAmount(typed), { problem: 'big' }, typed);
  }
});

test('T13, T14, T15: the app\'s own check of a date (R21, R22, R23)', async () => {
  const { readDay, dayFromToday, readSaving, SAVING_MESSAGES } = await import('../lib/entries.ts');
  assert.equal(readDay('2026-02-28'), '2026-02-28');
  assert.equal(readDay('2024-02-29'), '2024-02-29', 'a leap day');
  for (const typed of ['', '2026-02-30', '2026-13-01', '2025-02-29', '2026-00-10', '2026-01-00', '28/02/2026', '2026-2-8', 'today', '12026-01-01', '0000-00-00']) assert.equal(readDay(typed), null, JSON.stringify(typed));
  const noon = new Date(Date.UTC(2026, 11, 31, 12));
  assert.equal(dayFromToday(0, noon), '2026-12-31');
  assert.equal(dayFromToday(1, noon), '2027-01-01', 'over the end of a year');
  assert.equal(dayFromToday(-1, noon), '2026-12-30');
  const saving = (date) => readSaving({ name: 'Test Saving', amount: '1', date }, noon);
  assert.deepEqual(saving('2026-12-31'), { values: { name: 'Test Saving', amount: '1.00', date: '2026-12-31' } }, 'today');
  assert.deepEqual(saving('2027-01-01'), { values: { name: 'Test Saving', amount: '1.00', date: '2027-01-01' } }, 'tomorrow, for a time zone ahead');
  assert.deepEqual(saving('1900-01-01'), { values: { name: 'Test Saving', amount: '1.00', date: '1900-01-01' } });
  assert.deepEqual(saving('2027-01-02'), { problems: { date: SAVING_MESSAGES.dateRange } }, 'two days ahead');
  assert.deepEqual(saving('1899-12-31'), { problems: { date: SAVING_MESSAGES.dateRange } });
  assert.deepEqual(saving(''), { problems: { date: SAVING_MESSAGES.date } });
  assert.deepEqual(saving('2026-02-30'), { problems: { date: SAVING_MESSAGES.date } });
});

test('T8, T16, T33, T34: the app\'s own check of each form returns every problem at once, with its message (R16, R17, R41 to R44, R50)', async () => {
  const { readSaving, readGoal, SAVING_MESSAGES, GOAL_MESSAGES } = await import('../lib/entries.ts');
  assert.deepEqual(SAVING_MESSAGES, {
    nameEmpty: 'Enter a name for the saving.', nameLong: 'Use 60 characters or fewer.',
    amount: 'Enter an amount. Use numbers only.', amountBig: 'Enter an amount under 1 billion.',
    date: 'Enter the date the amount was true.', dateRange: 'Use today or an earlier date.',
  });
  assert.deepEqual(GOAL_MESSAGES, {
    nameEmpty: 'Enter a name for the goal.', nameLong: 'Use 60 characters or fewer.',
    target: 'Enter a target amount. Use numbers only.', targetZero: 'Enter a target above zero.', targetBig: 'Enter an amount under 1 billion.',
    date: 'Enter a target date.', datePast: 'Use a date after today.',
  });
  const noon = new Date(Date.UTC(2026, 5, 15, 12));
  assert.deepEqual(readSaving({ name: '  ', amount: 'abc', date: '' }, noon), { problems: { name: SAVING_MESSAGES.nameEmpty, amount: SAVING_MESSAGES.amount, date: SAVING_MESSAGES.date } });
  assert.deepEqual(readSaving({ name: 'x'.repeat(61), amount: '1000000000', date: '2026-06-17' }, noon), { problems: { name: SAVING_MESSAGES.nameLong, amount: SAVING_MESSAGES.amountBig, date: SAVING_MESSAGES.dateRange } });
  assert.deepEqual(readSaving({ name: ` ${'\u{1F3E0}'.repeat(60)} `, amount: '0', date: '2026-06-15' }, noon), { values: { name: '\u{1F3E0}'.repeat(60), amount: '0.00', date: '2026-06-15' } }, 'a character counts once, and the spaces around a name are not counted');
  assert.deepEqual(readGoal({ name: '', target: '', date: '' }, noon), { problems: { name: GOAL_MESSAGES.nameEmpty, target: GOAL_MESSAGES.target, date: GOAL_MESSAGES.date } });
  assert.deepEqual(readGoal({ name: 'x'.repeat(61), target: '0', date: '2026-06-15' }, noon), { problems: { name: GOAL_MESSAGES.nameLong, target: GOAL_MESSAGES.targetZero, date: GOAL_MESSAGES.datePast } });
  assert.deepEqual(readGoal({ name: 'Test Goal', target: '0.00', date: '2026-06-14' }, noon), { problems: { target: GOAL_MESSAGES.targetZero, date: GOAL_MESSAGES.datePast } });
  assert.deepEqual(readGoal({ name: 'Test Goal', target: '-1', date: '2026-02-30' }, noon), { problems: { target: GOAL_MESSAGES.target, date: GOAL_MESSAGES.date } });
  assert.deepEqual(readGoal({ name: 'Test Goal', target: '1,000,000,000', date: '2026-06-16' }, noon), { problems: { target: GOAL_MESSAGES.targetBig } });
  assert.deepEqual(readGoal({ name: ' Test Goal ', target: '0.01', date: '2026-06-16' }, noon), { values: { name: 'Test Goal', target: '0.01', date: '2026-06-16' } }, 'tomorrow is after today');
});

test('the app makes each save through the database rules, and reads what setup has reached (R14, R24, R38, R39, R52)', async () => {
  const { addFirstSaving, changeFirstSaving, setFirstGoal, skipFirstGoal, savingsToPick, firstSavingOf, SAVING_MESSAGES, GOAL_MESSAGES } = await import('../lib/entries.ts');
  const { setupOf } = await import('../lib/households.ts');
  const pool = ready().app;
  const mine = await household('through-the-app');
  const theirs = await withSaving('through-the-app-theirs');
  const named = { id: mine.id, name: 'Test Household through-the-app' };
  assert.deepEqual(await setupOf(pool, mine.personId), { household: named, hasSaving: false, ended: false });
  assert.equal(await firstSavingOf(pool, mine.personId, mine.id), null);
  assert.deepEqual(await addFirstSaving(pool, mine.personId, mine.id, { name: '', amount: '', date: '' }), { saved: false, problems: { name: SAVING_MESSAGES.nameEmpty, amount: SAVING_MESSAGES.amount, date: SAVING_MESSAGES.date } });
  assert.deepEqual(await addFirstSaving(pool, mine.personId, mine.id, { name: ' Test Saving ', amount: '1,250.5', date: day(0) }), { saved: true, added: true });
  assert.deepEqual(await addFirstSaving(pool, mine.personId, mine.id, { name: 'Test Saving Two', amount: '1', date: day(0) }), { saved: true, added: false });
  assert.deepEqual(await setupOf(pool, mine.personId), { household: named, hasSaving: true, ended: false });
  assert.deepEqual(await firstSavingOf(pool, mine.personId, mine.id), { name: 'Test Saving', amount: '1250.50', date: day(0) });
  assert.deepEqual(await changeFirstSaving(pool, mine.personId, mine.id, { name: 'Test Saving', amount: '1250.50', date: day(0) }), { saved: true, added: false });
  assert.deepEqual(await changeFirstSaving(pool, mine.personId, mine.id, { name: 'Test Saving', amount: '1300', date: day(0) }), { saved: true, added: true });
  const picks = await savingsToPick(pool, mine.personId, mine.id);
  assert.deepEqual(picks.map((p) => [p.name, p.taken]), [['Test Saving', false]]);
  assert.deepEqual(await savingsToPick(pool, mine.personId, theirs.id), [], 'another household\'s savings are not listed');
  await assert.rejects(addFirstSaving(pool, mine.personId, theirs.id, { name: 'Test Saving Taken', amount: '1', date: day(0) }), /not a member/);
  assert.deepEqual(await setFirstGoal(pool, mine.personId, mine.id, { name: 'Test Goal', target: '0', date: day(0) }, []), { saved: false, problems: { target: GOAL_MESSAGES.targetZero, date: GOAL_MESSAGES.datePast } });
  // A saving of another household that is sent as ticked is left out, and the goal is saved without it.
  assert.deepEqual(await setFirstGoal(pool, mine.personId, mine.id, { name: 'Test Goal', target: '500', date: day(1) }, [picks[0].id, theirs.savingId, 'not-an-identifier']), { saved: true, made: true });
  assert.deepEqual(await linksOf(mine.id), [{ goal_id: (await goalsOf(mine.id))[0].id, saving_id: picks[0].id }]);
  assert.deepEqual(await linksOf(theirs.id), []);
  assert.deepEqual(await setupOf(pool, mine.personId), { household: named, hasSaving: true, ended: true });
  assert.deepEqual(await setFirstGoal(pool, mine.personId, mine.id, { name: 'Test Goal Two', target: '500', date: day(1) }, []), { saved: true, made: false });
  assert.equal(await skipFirstGoal(pool, mine.personId, mine.id), false);
  assert.deepEqual((await savingsToPick(pool, mine.personId, mine.id)).map((p) => p.taken), [true]);
  assert.equal(await skipFirstGoal(pool, theirs.personId, theirs.id), true);
  await assert.rejects(skipFirstGoal(pool, mine.personId, theirs.id), /not a member/);
});
