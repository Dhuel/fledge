// Naming a household, below the screens: the database rules and the app's own check of a name.
// These are acceptance tests from 02_Specification/home-first-visit.md, part 4. Each name starts with its number there.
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

// A household with one member. The name is left out for a household that has none yet.
async function household(key, name = null) {
  const [{ id }] = await rows('insert into households (name) values ($1) returning id', [name]);
  const personId = await member(id, key);
  return { id, personId };
}

async function member(householdId, key) {
  const [{ id }] = await rows('insert into people (name, email, email_verified) values ($1, $2, true) returning id', [`Test Person ${key}`, `naming.${key}@test.example`]);
  await rows('insert into household_members (household_id, person_id) values ($1, $2)', [householdId, id]);
  return id;
}

const nameOf = async (id) => (await rows('select name from households where id = $1', [id]))[0].name;
const changesOf = (id) => rows('select * from change_log where household_id = $1 order by changed_at, id', [id]);
const setName = (client, id, name) => client.query('select name_household($1, $2)', [id, name]);

test('the second versioned script adds the record of changes, and the first script is not edited', async () => {
  const { versionFiles } = await import('../scripts/db-apply.mjs');
  assert.deepEqual(versionFiles().slice(0, 2), ['001-sign-in.sql', '002-home-first-visit.sql']);
  const tables = (await rows("select table_name from information_schema.tables where table_schema = 'public' order by 1")).map((r) => r.table_name);
  assert.ok(tables.includes('change_log'), 'the record of changes is made');
  assert.doesNotMatch(readFileSync('db/versions/002-home-first-visit.sql', 'utf8'), /\bsavings\b/, 'the savings table is left to the script that needs it, the third');
  const columns = (await rows("select column_name from information_schema.columns where table_name = 'change_log' order by ordinal_position")).map((r) => r.column_name);
  // The fourth script adds one more column, item_id, after these. See 03_Build/home-set-up.md.
  assert.deepEqual(columns.slice(0, 8), ['id', 'household_id', 'person_id', 'changed_at', 'item', 'field', 'before', 'after'], 'the columns in part 6 of the specification');
  assert.doesNotMatch(readFileSync('db/versions/001-sign-in.sql', 'utf8'), /change_log|name_household/, 'the first script is as it was');
});

test('T23: the database refuses an empty name and one of 61 characters (R37)', async () => {
  const mine = await household('twenty-three');
  for (const name of ['', '   ', null, 'x'.repeat(61)]) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(setName(client, mine.id, name), /households_name|name/, `refused: ${JSON.stringify(name)}`);
    }, { keep: true });
  }
  assert.equal(await nameOf(mine.id), null, 'nothing was saved');
  assert.deepEqual(await changesOf(mine.id), [], 'and nothing was recorded');
  // The rule is on the table itself, so it holds for every way in, the owner's account included.
  await assert.rejects(rows('update households set name = $2 where id = $1', [mine.id, 'x'.repeat(61)]), /households_name_length/);
  await assert.rejects(rows('update households set name = $2 where id = $1', [mine.id, '  ']), /check/);
  await asApp(mine.personId, (client) => setName(client, mine.id, 'x'.repeat(60)), { keep: true });
  assert.equal(await nameOf(mine.id), 'x'.repeat(60), 'a name of 60 characters is saved');
});

test('T23: the database removes the spaces around a name itself, and keeps those inside (R32, R37)', async () => {
  const mine = await household('twenty-three-spaces');
  await asApp(mine.personId, (client) => setName(client, mine.id, '  Test  Household  Spaces  '), { keep: true });
  assert.equal(await nameOf(mine.id), 'Test  Household  Spaces');
});

test('T29: the database refuses to name a household the person does not belong to (access rules)', async () => {
  const mine = await household('twenty-nine-mine');
  const theirs = await household('twenty-nine-theirs', 'Test Household Theirs');
  await asApp(mine.personId, async (client) => {
    await assert.rejects(setName(client, theirs.id, 'Test Household Taken'), /not a member|permission denied/);
  }, { keep: true });
  for (const who of [null, randomUUID()]) {
    await asApp(who, async (client) => {
      await assert.rejects(setName(client, theirs.id, 'Test Household Taken'), /not a member|permission denied/, 'nobody, and a person in no household');
    }, { keep: true });
  }
  assert.equal(await nameOf(theirs.id), 'Test Household Theirs', 'nothing was saved');
  assert.deepEqual(await changesOf(theirs.id), [], 'and nothing was recorded');
});

test('T29: the app\'s database account cannot change a household row or the record of changes directly (access rules)', async () => {
  const mine = await household('twenty-nine-direct', 'Test Household Direct');
  await asApp(mine.personId, (client) => setName(client, mine.id, 'Test Household Direct Two'), { keep: true });
  const attempts = [
    "update households set name = 'Test Household Other'",
    "insert into change_log (household_id, person_id, item, field, after) values ('" + mine.id + "', '" + mine.personId + "', 'household', 'name', 'Test Household Other')",
    "update change_log set after = 'Test Household Other'",
    'delete from change_log',
    'truncate change_log',
    'alter table change_log disable row level security',
    'drop policy members_read_their_changes on change_log',
  ];
  for (const attempt of attempts) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(client.query(attempt), /permission denied|must be owner/, attempt);
    });
  }
  assert.equal((await changesOf(mine.id)).length, 1, 'the one row is as it was');
});

test('T30: a member of one household gets nothing of another household\'s record of changes (access rules)', async () => {
  const mine = await household('thirty-mine');
  const theirs = await household('thirty-theirs');
  await asApp(mine.personId, (client) => setName(client, mine.id, 'Test Household Thirty Mine'), { keep: true });
  await asApp(theirs.personId, (client) => setName(client, theirs.id, 'Test Household Thirty Theirs'), { keep: true });
  await asApp(mine.personId, async (client) => {
    assert.deepEqual((await client.query('select * from change_log where household_id = $1', [theirs.id])).rows, [], 'asking for the other household by its identifier');
    assert.deepEqual((await client.query('select after from change_log')).rows, [{ after: 'Test Household Thirty Mine' }], 'asking for every row returns their own only');
  });
  await asApp(null, async (client) => {
    assert.deepEqual((await client.query('select * from change_log')).rows, [], 'with no signed-in person, nothing is returned');
  });
  await asApp(mine.personId, async (client) => {
    await client.query('set local row_security = off');
    await assert.rejects(client.query('select * from change_log'), /row-level security/, 'asking to skip the rules is refused, not obeyed');
  });
});

test('T27: each save is one row with the person, the time, the name before and the name after (R40)', async () => {
  const mine = await household('twenty-seven-db');
  const second = await member(mine.id, 'twenty-seven-db-second');
  const started = new Date(Date.now() - 1000);
  await asApp(mine.personId, (client) => setName(client, mine.id, 'Test Household First'), { keep: true });
  await asApp(second, (client) => setName(client, mine.id, 'Test Household Second'), { keep: true });
  const changes = await changesOf(mine.id);
  assert.deepEqual(changes.map((c) => [c.person_id, c.item, c.field, c.before, c.after]), [
    [mine.personId, 'household', 'name', null, 'Test Household First'],
    [second, 'household', 'name', 'Test Household First', 'Test Household Second'],
  ]);
  for (const change of changes) assert.ok(change.changed_at >= started && change.changed_at <= new Date(Date.now() + 1000), 'the time is when it was saved');
  assert.equal(await nameOf(mine.id), 'Test Household Second', 'the newest save is the one kept (R39)');
});

test('the name and its record are saved in one step: when the record cannot be written, the name is not saved', async () => {
  const mine = await household('one-step', 'Test Household Before');
  await rows('alter table change_log add constraint test_refuses_every_row check (false) not valid');
  try {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(setName(client, mine.id, 'Test Household After'), /test_refuses_every_row/);
    }, { keep: true });
  } finally {
    await rows('alter table change_log drop constraint test_refuses_every_row');
  }
  assert.equal(await nameOf(mine.id), 'Test Household Before');
  assert.deepEqual(await changesOf(mine.id), []);
});

test('T20, T21, T22: the app\'s own check of a name, before the database is asked (R32, R33, R34, R37)', async () => {
  const { readName, NAME_LIMIT, NAME_MESSAGES } = await import('../lib/households.ts');
  assert.equal(NAME_LIMIT, 60);
  assert.deepEqual(NAME_MESSAGES, { empty: 'Enter a name for your household.', long: 'Use 60 characters or fewer.' });
  assert.deepEqual(readName('  Test  Household  Spaces  '), { name: 'Test  Household  Spaces' });
  assert.deepEqual(readName(''), { problem: 'empty' });
  assert.deepEqual(readName(' \t '), { problem: 'empty' });
  assert.deepEqual(readName('x'.repeat(61)), { problem: 'long' });
  assert.deepEqual(readName(` ${'x'.repeat(60)} `), { name: 'x'.repeat(60) }, 'the spaces around a name are not counted');
  // A character outside the basic set counts once, as the database counts it.
  assert.deepEqual(readName('é'.repeat(60)), { name: 'é'.repeat(60) });
  assert.deepEqual(readName('\u{1F3E0}'.repeat(60)), { name: '\u{1F3E0}'.repeat(60) });
  assert.deepEqual(readName('\u{1F3E0}'.repeat(61)), { problem: 'long' });
});

test('the app names a household through the database rules, and reads what setup has reached (R3, R37)', async () => {
  const { nameHousehold, setupOf } = await import('../lib/households.ts');
  const mine = await household('through-the-app');
  const theirs = await household('through-the-app-theirs', 'Test Household Not Mine');
  const pool = ready().app;
  assert.deepEqual(await setupOf(pool, mine.personId), { household: { id: mine.id, name: null }, hasSaving: false, ended: false });
  assert.equal(await setupOf(pool, randomUUID()), null, 'a person in no household has no setup');
  assert.deepEqual(await nameHousehold(pool, mine.personId, mine.id, '   '), { saved: false, problem: 'empty' });
  assert.deepEqual(await nameHousehold(pool, mine.personId, mine.id, 'x'.repeat(61)), { saved: false, problem: 'long' });
  assert.deepEqual(await nameHousehold(pool, mine.personId, mine.id, ' Test Household Mine '), { saved: true, first: true, name: 'Test Household Mine' });
  assert.deepEqual(await nameHousehold(pool, mine.personId, mine.id, 'Test Household Mine Two'), { saved: true, first: false, name: 'Test Household Mine Two' });
  assert.deepEqual(await setupOf(pool, mine.personId), { household: { id: mine.id, name: 'Test Household Mine Two' }, hasSaving: false, ended: false });
  await assert.rejects(nameHousehold(pool, mine.personId, theirs.id, 'Test Household Taken'), /not a member/);
  assert.equal(await nameOf(theirs.id), 'Test Household Not Mine');
});
