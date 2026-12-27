// Sign-in, below the screens: the database rules, the settings, the cookie, and the owner's commands.
// These are acceptance tests from 02_Specification/sign-in.md, part 4. Each name starts with its number there.
// The database is a throwaway one on this computer, and Google is a stand-in. The tests of the screens are in tests/app.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { checkFile } from '../scripts/check-files.mjs';
import { startDatabase } from './helpers/database.mjs';
import { codeFor, installGoogleStandIn } from './helpers/google-stand-in.mjs';

let db = null;
let failure = null;
let asked = [];

before(async () => {
  try {
    db = await startDatabase();
    asked = installGoogleStandIn();
  } catch (error) { failure = error; }
}, { timeout: 240000 });

after(async () => {
  // The app's own connections, if a test loaded them.
  const { closePool } = await import('../lib/db.ts').catch(() => ({}));
  if (closePool) await closePool();
  if (db) await db.stop();
});

const ready = () => { if (failure) throw failure; return db; };
const rows = async (sql, params) => (await ready().owner.query(sql, params)).rows;

// Runs work as the app's database account, inside one transaction, as one signed-in person or as nobody.
async function asApp(personId, work) {
  const client = await ready().app.connect();
  try {
    await client.query('begin');
    if (personId) await client.query("select set_config('fledge.person_id', $1, true)", [personId]);
    return await work(client);
  } finally {
    await client.query('rollback').catch(() => {});
    client.release();
  }
}

// Runs one of the owner's commands in a terminal of its own, typing the address when it asks.
function runCommand(args, typed) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, ['scripts/invitations.mjs', ...args], { env: { ...process.env, DATABASE_URL: ready().ownerUrl }, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (chunk) => { out += chunk; });
    child.stderr.on('data', (chunk) => { out += chunk; });
    child.on('error', fail);
    child.on('close', (code) => done({ code, out }));
    child.stdin.end(typed + '\n');
  });
}

async function household(name, memberEmail) {
  const [{ id }] = await rows('insert into households (name) values ($1) returning id', [name]);
  const [{ id: personId }] = await rows('insert into people (name, email, email_verified) values ($1, $2, true) returning id', [`Member of ${name}`, memberEmail]);
  await rows('insert into household_members (household_id, person_id) values ($1, $2)', [id, personId]);
  return { id, personId };
}

test('T12: a person in one household gets nothing of another household from the database (access rules)', async () => {
  const mine = await household('Test Household A', 'member.a@test.example');
  const theirs = await household('Test Household B', 'member.b@test.example');
  await asApp(mine.personId, async (client) => {
    assert.deepEqual((await client.query('select name from households')).rows, [{ name: 'Test Household A' }]);
    assert.deepEqual((await client.query('select * from households where id = $1', [theirs.id])).rows, [], 'asking for the other household by its identifier');
    assert.deepEqual((await client.query('select * from household_members where household_id = $1', [theirs.id])).rows, []);
    assert.deepEqual((await client.query('select person_id from household_members')).rows, [{ person_id: mine.personId }]);
  });
  await asApp(null, async (client) => {
    assert.deepEqual((await client.query('select * from households')).rows, [], 'with no signed-in person, no household is returned');
  });
  await asApp(randomUUID(), async (client) => {
    assert.deepEqual((await client.query('select * from households')).rows, [], 'a person in no household sees none');
  });
});

test('T12: the app\'s database account cannot switch the household rules off, or read the invitation list (access rules)', async () => {
  const mine = await household('Test Household C', 'member.c@test.example');
  await household('Test Household D', 'member.d@test.example');
  for (const attempt of ['alter table households disable row level security', 'alter table households owner to current_user', 'drop policy members_read_their_households on households', "insert into households (name) values ('Test Household E')", "update households set name = 'x'", 'delete from household_members']) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(client.query(attempt), /permission denied|must be owner/, attempt);
    });
  }
  await asApp(mine.personId, async (client) => {
    await client.query('set local row_security = off');
    await assert.rejects(client.query('select * from households'), /row-level security/, 'asking to skip the rules is refused, not obeyed');
  });
  for (const table of ['invitations', 'refused_sign_ins']) {
    await asApp(mine.personId, async (client) => {
      await assert.rejects(client.query(`select * from ${table}`), /permission denied/, `${table} is closed to the app`);
    });
  }
  const [{ bypass, superuser }] = await rows("select rolbypassrls as bypass, rolsuper as superuser from pg_roles where rolname = 'fledge_web'");
  assert.deepEqual({ bypass, superuser }, { bypass: false, superuser: false });
});

test('T12: the app reads a person\'s household through the same rules (access rules)', async () => {
  const mine = await household('Test Household F', 'member.f@test.example');
  const { householdOf } = await import('../lib/households.ts');
  assert.deepEqual(await householdOf(ready().app, mine.personId), { id: mine.id, name: 'Test Household F' });
  assert.equal(await householdOf(db.app, randomUUID()), null);
});

// The sign-in settings, loaded the way the app loads them: from the five names in part 7 of the specification.
async function loadedAuth(baseURL) {
  process.env.DATABASE_URL = ready().appUrl;
  process.env.BETTER_AUTH_URL = baseURL;
  process.env.BETTER_AUTH_SECRET = randomBytes(32).toString('hex');
  process.env.GOOGLE_CLIENT_ID = 'stand-in-client';
  process.env.GOOGLE_CLIENT_SECRET = randomBytes(16).toString('hex');
  const { loadAuth } = await import('../lib/auth.ts');
  return loadAuth();
}

test('T20: over a secure connection the session cookie is closed to page scripts and sent securely only (R17)', async () => {
  const base = 'https://fledge.test';
  const auth = await loadedAuth(base);
  const [{ id: householdId }] = await rows('insert into households default values returning id');
  await rows('insert into invitations (email, household_id) values ($1, $2)', ['twenty@test.example', householdId]);
  const start = await auth.handler(new Request(`${base}/api/auth/sign-in/social`, { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ provider: 'google', callbackURL: '/', newUserCallbackURL: '/welcome', errorCallbackURL: '/not-invited' }) }));
  const google = new URL((await start.json()).url);
  const cookie = start.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ');
  const code = codeFor({ sub: 'stand-in-twenty', email: 'twenty@test.example', email_verified: true, name: 'Test Person twenty' });
  const back = await auth.handler(new Request(`${base}/api/auth/callback/google?code=${code}&state=${google.searchParams.get('state')}`, { headers: { cookie } }));
  assert.equal(back.headers.get('location'), '/welcome', 'the sign-in succeeded');
  const session = back.headers.getSetCookie().find((line) => /session_token=[^;]+/.test(line) && !/Max-Age=0/i.test(line));
  assert.ok(session, 'a session cookie is set');
  const attributes = session.split(';').map((part) => part.trim().toLowerCase());
  assert.ok(attributes.includes('httponly'), 'closed to page scripts');
  assert.ok(attributes.includes('secure'), 'secure only');
  assert.ok(attributes.includes('samesite=lax'));
  assert.ok(attributes.includes('path=/'));
  assert.match(session, /^__Secure-/, 'the browser itself refuses this name over a plain connection');
  for (const line of [...start.headers.getSetCookie(), ...back.headers.getSetCookie()]) {
    assert.match(line, /;\s*HttpOnly/i, 'every cookie sign-in sets is closed to page scripts');
    assert.match(line, /;\s*Secure/i);
  }
  assert.deepEqual([...new Set(asked)], ['https://oauth2.googleapis.com/token'], 'only the stand-in was asked, and only for the token');
});

test('T21: usage reporting is off and password sign-in is off (R1, R20)', async () => {
  const auth = await loadedAuth('https://fledge.test');
  assert.equal(auth.options.telemetry.enabled, false, 'usage reporting is set off by name');
  assert.notEqual(auth.options.emailAndPassword?.enabled, true, 'password sign-in is off');
  assert.deepEqual(Object.keys(auth.options.socialProviders), ['google'], 'Google is the only way in');
  assert.deepEqual(auth.options.plugins ?? [], [], 'nothing adds another way in');
  assert.equal(auth.options.session.expiresIn, 7 * 24 * 60 * 60, 'a session lasts 7 days without use (R14)');
  assert.equal(auth.options.session.updateAge, 0, 'and every use renews it');
  assert.notEqual(auth.options.session.cookieCache?.enabled, true, 'a session is checked in the database every time (R30)');
});

test('T21: the app refuses to start sign-in with a setting missing (R21)', async () => {
  await loadedAuth('https://fledge.test');
  const { loadAuth } = await import('../lib/auth.ts');
  for (const name of ['DATABASE_URL', 'BETTER_AUTH_URL', 'BETTER_AUTH_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']) {
    const kept = process.env[name];
    delete process.env[name];
    assert.throws(() => loadAuth(), new RegExp(name), `${name} is named when it is missing`);
    process.env[name] = kept;
  }
});

test('T26: with its setting missing or empty, the daily job refuses every request (R34)', async () => {
  const { removeOldRefusals } = await import('../lib/jobs.ts');
  await rows("insert into refused_sign_ins (email, reason, refused_at) values ('old.job@test.example', 'not_on_list', now() - interval '31 days'), ('new.job@test.example', 'not_on_list', now() - interval '29 days')");
  const old = () => rows('select 1 from refused_sign_ins where email = $1', ['old.job@test.example']);
  const word = randomBytes(24).toString('hex');
  const ask = (authorization) => new Request('https://fledge.test/api/jobs/remove-old-refusals', { headers: authorization === null ? {} : { authorization } });
  for (const setting of [undefined, '']) {
    for (const authorization of [null, 'Bearer ', 'Bearer undefined', `Bearer ${word}`]) {
      const reply = await removeOldRefusals(ask(authorization), ready().app, setting);
      assert.equal(reply.status, 401, 'the job is never open by accident');
    }
  }
  assert.equal((await old()).length, 1, 'nothing was removed');
  for (const authorization of [null, `Bearer ${word}x`, `Bearer ${word.slice(1)}`, word, `bearer${word}`]) {
    assert.equal((await removeOldRefusals(ask(authorization), db.app, word)).status, 401);
  }
  assert.equal((await old()).length, 1, 'a wrong value removes nothing');
  assert.equal((await removeOldRefusals(ask(`Bearer ${word}`), db.app, word)).status, 200);
  assert.deepEqual(await old(), [], 'the right value removes the 31 day old record');
  assert.equal((await rows('select 1 from refused_sign_ins where email = $1', ['new.job@test.example'])).length, 1, 'and the 29 day old one stays');
});

test('T26: sign-in itself does not need the daily job\'s setting (R34)', async () => {
  const kept = process.env.CRON_SECRET;
  delete process.env.CRON_SECRET;
  const auth = await loadedAuth('https://fledge.test');
  assert.ok(auth.handler, 'the app still starts without it');
  if (kept !== undefined) process.env.CRON_SECRET = kept;
  assert.match(readFileSync('lib/jobs.ts', 'utf8'), /CRON_SECRET/, 'the job reads the name the hosting provider uses');
});

test('T24: the command that adds an address, asking for a new household (R29)', async () => {
  const result = await runCommand(['add', '--new-household'], 'Twenty-Four@Test.Example');
  assert.equal(result.code, 0, result.out);
  const [invitation] = await rows('select * from invitations where lower(email) = $1', ['twenty-four@test.example']);
  assert.ok(invitation, 'the address is on the list');
  assert.equal(invitation.accepted_at, null);
  const [home] = await rows('select name from households where id = $1', [invitation.household_id]);
  assert.deepEqual(home, { name: null }, 'the household exists with no name');
});

test('T24: the command that adds an address to a household that has a name (R29)', async () => {
  const [{ id }] = await rows('insert into households (name) values ($1) returning id', ['Test Household Named']);
  const result = await runCommand(['add', '--household', 'Test Household Named'], 'joins.named@test.example');
  assert.equal(result.code, 0, result.out);
  assert.deepEqual(await rows('select household_id from invitations where email = $1', ['joins.named@test.example']), [{ household_id: id }]);
  const unknown = await runCommand(['add', '--household', 'No Such Household'], 'nobody.named@test.example');
  assert.notEqual(unknown.code, 0, 'a household that does not exist is refused');
  const twice = await runCommand(['add', '--new-household'], 'JOINS.named@test.example');
  assert.notEqual(twice.code, 0, 'an address already on the list is refused');
  const notAnAddress = await runCommand(['add', '--new-household'], 'not an address');
  assert.notEqual(notAnAddress.code, 0);
  const neither = await runCommand(['add'], 'neither.named@test.example');
  assert.notEqual(neither.code, 0, 'the household must be named, or a new one asked for');
  assert.equal((await rows('select count(*)::int as n from invitations where email like $1', ['%.named@test.example']))[0].n, 1);
});

test('T23: the command that removes an address ends its sessions and deletes nothing else (R30, R31)', async () => {
  const mine = await household('Test Household Removed', 'removed@test.example');
  await rows('insert into invitations (email, household_id, accepted_at) values ($1, $2, now())', ['removed@test.example', mine.id]);
  await rows("insert into sessions (person_id, token, expires_at) values ($1, $2, now() + interval '7 days'), ($1, $3, now() + interval '7 days')", [mine.personId, randomBytes(16).toString('hex'), randomBytes(16).toString('hex')]);
  const result = await runCommand(['remove'], 'Removed@Test.Example');
  assert.equal(result.code, 0, result.out);
  assert.deepEqual(await rows('select * from invitations where email = $1', ['removed@test.example']), [], 'off the list');
  assert.deepEqual(await rows('select * from sessions where person_id = $1', [mine.personId]), [], 'both open sessions ended');
  assert.equal((await rows('select 1 from people where id = $1', [mine.personId])).length, 1, 'the person record stays');
  assert.equal((await rows('select 1 from households where id = $1', [mine.id])).length, 1, 'the household stays');
  assert.equal((await rows('select 1 from household_members where person_id = $1', [mine.personId])).length, 1);
  const again = await runCommand(['remove'], 'removed@test.example');
  assert.notEqual(again.code, 0, 'removing an address that is not on the list says so');
});

test('T24: the commands take the address from the keyboard, never from the command line (R32)', async () => {
  const result = await runCommand(['add', '--new-household', 'on.the.line@test.example'], '');
  assert.notEqual(result.code, 0);
  assert.deepEqual(await rows('select * from invitations where email = $1', ['on.the.line@test.example']), []);
  const source = readFileSync('scripts/invitations.mjs', 'utf8');
  assert.doesNotMatch(source, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'the script holds no address');
});

test('the versioned script applies once, and a second run changes nothing', async () => {
  const { applyVersions, versionFiles } = await import('../scripts/db-apply.mjs');
  assert.ok(versionFiles().includes('001-sign-in.sql'));
  const client = await ready().owner.connect();
  try { assert.deepEqual(await applyVersions(client), []); } finally { client.release(); }
  const tables = (await rows("select table_name from information_schema.tables where table_schema = 'public' order by 1")).map((r) => r.table_name);
  assert.deepEqual(tables, ['change_log', 'goal_savings', 'goals', 'household_members', 'households', 'invitations', 'linked_accounts', 'people', 'refused_sign_ins', 'saving_balances', 'savings', 'schema_versions', 'sessions', 'verifications']);
});

// Every file git tracks, and every new file it would track.
const repositoryFiles = () => execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter((f) => f && existsSync(f));
const isBinary = (file) => /\.(png|jpg|jpeg|gif|webp|ico|woff2?)$/i.test(file);
const scan = () => repositoryFiles().filter((f) => !isBinary(f) && statSync(f).size < 1024 * 1024 && f !== 'package-lock.json').flatMap((f) => checkFile(f, readFileSync(f, 'utf8')));

test('T15: the repository holds no secret, and the settings file holds names only (R21)', () => {
  assert.deepEqual(scan().filter((p) => p.kind !== 'email address'), []);
  const lines = readFileSync('.env.example', 'utf8').split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#'));
  for (const line of lines) assert.match(line, /^[A-Z][A-Z0-9_]*=$/, 'a name with no value');
  assert.deepEqual(lines.map((line) => line.slice(0, -1)).sort(), ['BETTER_AUTH_SECRET', 'BETTER_AUTH_URL', 'CRON_SECRET', 'DATABASE_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']);
  assert.equal(repositoryFiles().some((f) => /(^|\/)\.env(\.(?!example$)[^/]*)?$/.test(f)), false, 'no settings file with values is tracked');
});

test('T25: the only email addresses in the repository are plain test addresses (R32)', () => {
  const PLAIN = /@(example\.(com|org|net)|([a-z0-9-]+\.)+example)$/i;
  // Two addresses that belong to services, not to people: the ones git hosting and commit credits use.
  const SERVICE = /@(users\.noreply\.github\.com|anthropic\.com)$/i;
  const found = [];
  for (const file of repositoryFiles().filter((f) => !isBinary(f) && statSync(f).size < 1024 * 1024 && f !== 'package-lock.json')) {
    for (const address of readFileSync(file, 'utf8').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []) {
      if (!PLAIN.test(address) && !SERVICE.test(address)) found.push(file);
    }
  }
  assert.deepEqual([...new Set(found)], [], 'files with an address that is not a plain test address');
  assert.deepEqual(scan().filter((p) => p.kind === 'email address'), [], 'and the file check agrees');
  const app = repositoryFiles().filter((f) => /^(app|lib)\//.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  assert.doesNotMatch(app, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'the app itself holds no address at all (R24)');
});
