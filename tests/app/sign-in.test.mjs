// Sign-in, as the built app does it. Run `npm run build` first, then `npm run test:app`.
// These are acceptance tests from 02_Specification/sign-in.md, part 4. Each name starts with its number there.
// Google is a stand-in, the database is a throwaway one on this computer, and every address is a plain test address.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { startApp } from '../helpers/app.mjs';
import { STAND_IN } from '../helpers/google-stand-in.mjs';

let app = null;
let failure = null;

before(async () => {
  try { app = await startApp(); } catch (error) { failure = error; }
}, { timeout: 240000 });

after(async () => { if (app) await app.stop(); });

const ready = () => { if (failure) throw failure; return app; };

// What the stand-in for Google answers for one person.
const person = (key, more = {}) => ({ sub: `stand-in-${key}`, email: `${key}@test.example`, email_verified: true, name: `Test Person ${key}`, ...more });

const peopleWith = (email) => ready().rows('select * from people where lower(email) = lower($1)', [email]);
const sessionsOf = (email) => ready().rows('select s.* from sessions s join people p on p.id = s.person_id where lower(p.email) = lower($1)', [email]);
const refusalsOf = (email) => ready().rows('select * from refused_sign_ins where lower(email) = lower($1)', [email]);

const HEADING_REFUSED = 'This Google account is not on the invitation list';

test('T1: an invited address signs in for the first time (R3, R4, R12)', async () => {
  const who = person('one');
  const invitation = await ready().invite(who.email);
  const visitor = app.visitor();
  const { landed } = await visitor.signIn(who);
  assert.equal(landed.path, '/welcome');
  assert.match(landed.text, /Welcome to Fledge/);
  const people = await peopleWith(who.email);
  assert.equal(people.length, 1, 'one person record');
  assert.equal((await sessionsOf(who.email)).length, 1, 'one session');
  assert.ok(visitor.hasSession());
  const members = await app.rows('select household_id from household_members where person_id = $1', [people[0].id]);
  assert.deepEqual(members.map((m) => m.household_id), [invitation.householdId], 'joined the household the invitation names');
  const [stored] = await app.rows('select accepted_at from invitations where lower(email) = lower($1)', [who.email]);
  assert.ok(stored.accepted_at, 'the invitation is marked accepted');
});

test('T2: the same address signs in again (R5, R11)', async () => {
  const who = person('two');
  await ready().invite(who.email);
  await app.visitor().signIn(who);
  const [first] = await peopleWith(who.email);
  await new Promise((done) => setTimeout(done, 50));
  const { landed } = await app.visitor().signIn({ ...who, name: 'Test Person two, renamed' });
  assert.equal(landed.path, '/', 'a later sign-in goes straight to Home');
  assert.match(landed.html, /<h1\b[^>]*>Home<\/h1>/);
  const people = await peopleWith(who.email);
  assert.equal(people.length, 1, 'still one person record');
  assert.equal(people[0].id, first.id);
  assert.ok(people[0].last_signed_in_at > first.last_signed_in_at, 'the last sign-in time is newer');
  assert.equal(people[0].name, 'Test Person two, renamed', 'the name is updated');
});

test('T3: an address that is not on the list is refused (R6, R7, R8)', async () => {
  const who = person('three');
  const visitor = ready().visitor();
  const { landed } = await visitor.signIn(who);
  assert.equal(landed.path, '/not-invited');
  assert.match(landed.text, new RegExp(HEADING_REFUSED));
  assert.match(landed.text, /Fledge is open by invitation for now\./);
  assert.ok(landed.text.includes(`Signed in as ${who.email}`), 'the refused screen shows the address Google gave');
  assert.deepEqual(await peopleWith(who.email), [], 'no person record');
  assert.equal(visitor.hasSession(), false, 'no session');
  assert.equal((await app.rows('select count(*)::int as n from sessions s where not exists (select 1 from people p where p.id = s.person_id)'))[0].n, 0);
  const refusals = await refusalsOf(who.email);
  assert.equal(refusals.length, 1, 'one refusal recorded');
  assert.equal(refusals[0].reason, 'not_on_list');
  assert.ok(Date.now() - refusals[0].refused_at.getTime() < 60000, 'with the time');
  assert.equal((await visitor.open('/')).path, '/sign-in', 'and Home stays closed');
});

test('T4: capital letters in the address make no difference (R3)', async () => {
  await ready().invite('Capital.Four@Test.Example');
  const invitedWithCapitals = await app.visitor().signIn(person('capital.four'));
  assert.equal(invitedWithCapitals.landed.path, '/welcome');
  await app.invite('lower.four@test.example');
  const googleGivesCapitals = await app.visitor().signIn(person('lower.four', { email: 'Lower.Four@Test.Example' }));
  assert.equal(googleGivesCapitals.landed.path, '/welcome');
  assert.equal((await peopleWith('lower.four@test.example')).length, 1);
});

test('T5: the first person in a household with no name is welcomed to Fledge (R9)', async () => {
  const who = person('five');
  await ready().invite(who.email, { new: true });
  const { landed } = await app.visitor().signIn(who);
  assert.equal(landed.path, '/welcome');
  assert.match(landed.html, /<h1\b[^>]*>Welcome to Fledge<\/h1>/);
  assert.match(landed.text, /You are starting a new household\./);
  assert.match(landed.html, /<a\b[^>]*>Name your household<\/a>/, 'the button to name the household');
  assert.doesNotMatch(landed.html, />Continue</);
});

test('T6: a person joining a household that has a name is welcomed to it (R10)', async () => {
  const first = person('six');
  const { householdId } = await ready().invite(first.email, { new: true });
  await app.rows('update households set name = $2 where id = $1', [householdId, 'Test Household Six']);
  const second = person('six.joins');
  await app.invite(second.email, { name: 'Test Household Six' });
  const { landed } = await app.visitor().signIn(second);
  assert.equal(landed.path, '/welcome');
  assert.equal(landed.text.includes('Welcome to Test Household Six'), true);
  assert.match(landed.html, /<a\b[^>]*>Continue<\/a>/);
  assert.doesNotMatch(landed.text, /Name your household/, 'it asks for no name');
  const members = await app.rows('select 1 from household_members where household_id = $1', [householdId]);
  assert.equal(members.length, 1, 'only the person who signed in has joined so far');
});

test('T7: a visitor with no session is sent to the sign-in screen (R13)', async () => {
  for (const path of ['/', '/welcome', '/a-page-that-does-not-exist']) {
    const visitor = ready().visitor();
    const first = await visitor.request(path);
    assert.ok(first.status >= 300 && first.status < 400, `${path} redirects`);
    assert.equal(new URL(first.headers.get('location'), app.origin).pathname, '/sign-in');
  }
  const landed = await app.visitor().open('/');
  assert.equal(landed.path, '/sign-in');
  assert.match(landed.html, /<h1\b[^>]*>Sign in<\/h1>/);
  const forged = app.visitor();
  forged.cookies.set('better-auth.session_token', 'not-a-real-session.not-a-real-signature');
  assert.equal((await forged.open('/')).path, '/sign-in', 'a made-up cookie is not a session');
});

test('T8: "Sign out" ends the session at once (R15)', async () => {
  const who = person('eight');
  await ready().invite(who.email);
  const visitor = app.visitor();
  await visitor.signIn(who);
  const home = await visitor.open('/');
  assert.equal(home.path, '/');
  assert.match(home.html, /<form\b[^>]*action="\/sign-out"[^>]*>[\s\S]*?Sign out[\s\S]*?<\/form>/);
  const reply = await visitor.post('/sign-out');
  assert.equal(reply.status, 303);
  assert.equal(new URL(reply.headers.get('location'), app.origin).pathname, '/sign-in');
  assert.equal(visitor.hasSession(), false);
  assert.deepEqual(await sessionsOf(who.email), [], 'the session row is gone');
  assert.equal((await visitor.open('/')).path, '/sign-in');
});

test('T8: "Not you? Sign out" on the welcome screen does the same (R15)', async () => {
  const who = person('eight.welcome');
  await ready().invite(who.email);
  const visitor = app.visitor();
  const { landed } = await visitor.signIn(who);
  assert.match(landed.html, /<form\b[^>]*action="\/sign-out"[^>]*>[\s\S]*?Not you\? Sign out[\s\S]*?<\/form>/);
  await visitor.post('/sign-out');
  assert.equal((await visitor.open('/welcome')).path, '/sign-in');
});

test('T8: "Sign out" on the refused screen returns to the sign-in screen (R15)', async () => {
  const visitor = ready().visitor();
  const { landed } = await visitor.signIn(person('eight.refused'));
  assert.match(landed.html, /<form\b[^>]*action="\/sign-out"[^>]*>[\s\S]*?Sign out[\s\S]*?<\/form>/);
  const reply = await visitor.post('/sign-out');
  assert.equal(new URL(reply.headers.get('location'), app.origin).pathname, '/sign-in');
  assert.equal((await visitor.open('/not-invited')).path, '/sign-in', 'the refused screen no longer shows the address');
});

test('T9: a session last used 8 days ago has ended (R14)', async () => {
  const who = person('nine');
  await ready().invite(who.email);
  const visitor = app.visitor();
  await visitor.signIn(who);
  const [session] = await sessionsOf(who.email);
  // Last used 8 days ago, so its 7 days ran out a day ago.
  await app.rows("update sessions set updated_at = now() - interval '8 days', expires_at = now() - interval '1 day' where id = $1", [session.id]);
  assert.equal((await visitor.open('/')).path, '/sign-in');
});

test('T10: a session last used 6 days ago is open, and using it gives 7 more days (R14)', async () => {
  const who = person('ten');
  await ready().invite(who.email);
  const visitor = app.visitor();
  await visitor.signIn(who);
  const [session] = await sessionsOf(who.email);
  await app.rows("update sessions set updated_at = now() - interval '6 days', expires_at = now() + interval '1 day' where id = $1", [session.id]);
  const home = await visitor.open('/');
  assert.equal(home.path, '/');
  assert.match(home.html, /<h1\b[^>]*>Home<\/h1>/);
  const [after] = await sessionsOf(who.email);
  const daysLeft = (after.expires_at.getTime() - Date.now()) / 86400000;
  assert.ok(daysLeft > 6.9 && daysLeft <= 7, `the session now ends in 7 days, found ${daysLeft.toFixed(2)}`);
  assert.ok(home.setCookie.some((line) => /session_token=/.test(line) && /Max-Age=604800/i.test(line)), 'and the cookie is renewed for 7 days');
});

test('T11: nothing from Google is kept but the name, the address and the account identifier (R18, R19, R28)', async () => {
  const who = person('eleven');
  await ready().invite(who.email);
  await app.visitor().signIn(who);
  await app.visitor().signIn(who);
  const [stored] = await peopleWith(who.email);
  const accounts = await app.rows('select * from linked_accounts where person_id = $1', [stored.id]);
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].provider, 'google');
  assert.equal(accounts[0].account_id, who.sub);
  for (const column of ['access_token', 'refresh_token', 'id_token', 'access_token_expires_at', 'refresh_token_expires_at', 'scope', 'password']) {
    assert.equal(accounts[0][column], null, `linked_accounts.${column} is empty`);
  }
  const sessions = await sessionsOf(who.email);
  assert.equal(sessions.length, 2, 'both sign-ins made a session');
  for (const session of sessions) {
    assert.equal(session.ip_address, null, 'no network address');
    assert.equal(session.user_agent, null, 'no browser description');
  }
  assert.deepEqual(Object.keys(stored).sort(), ['created_at', 'email', 'email_verified', 'id', 'last_signed_in_at', 'name', 'updated_at'], 'a person has no picture column');
  // Nothing the stand-in sent, and nothing about the browser, is anywhere in the sign-in tables.
  const everything = (await Promise.all(['people', 'sessions', 'linked_accounts', 'verifications'].map((table) => app.rows(`select to_jsonb(t)::text as row from ${table} t`)))).flat().map((r) => r.row).join('\n');
  for (const unwanted of [STAND_IN.accessToken, STAND_IN.refreshToken, STAND_IN.picture, 'stand-in-signature', 'StandInBrowser', '203.0.113.7']) {
    assert.equal(everything.includes(unwanted), false, `found "${unwanted}" in the database`);
  }
});

test('T13: signing in or signing up with a password is refused (R1)', async () => {
  const who = person('thirteen');
  await ready().invite(who.email);
  // Made up for this run. It is never a real password.
  const typed = randomBytes(12).toString('hex');
  const send = (visitor, path) => visitor.request(path, { method: 'POST', headers: { origin: app.origin, 'content-type': 'application/json' }, body: JSON.stringify({ email: who.email, password: typed, name: who.name }) });
  const other = person('thirteen.signed-in');
  await app.invite(other.email);
  const signedIn = app.visitor();
  await signedIn.signIn(other);
  for (const path of ['/api/auth/sign-up/email', '/api/auth/sign-in/email']) {
    // With no session, the request is turned away to the sign-in screen like any other (R13).
    const visitor = app.visitor();
    const reply = await send(visitor, path);
    assert.equal(reply.status, 307, `${path} is turned away`);
    assert.equal(new URL(reply.headers.get('location'), app.origin).pathname, '/sign-in');
    assert.equal(visitor.hasSession(), false);
    // With a session, it reaches the app, and the app has no such address.
    assert.equal((await send(signedIn, path)).status, 404, `${path} does not exist`);
  }
  assert.deepEqual(await peopleWith(who.email), []);
  const signIn = await app.visitor().open('/sign-in');
  assert.doesNotMatch(signIn.html, /<input\b[^>]*type="(password|email|text)"/i, 'no page asks for a password');
  assert.match(signIn.text, /Sign in with Google/);
});

test('T16: an invited address that Google has not verified is refused (R25, R27)', async () => {
  const who = person('sixteen', { email_verified: false });
  await ready().invite(who.email);
  const visitor = app.visitor();
  const { landed } = await visitor.signIn(who);
  assert.equal(landed.path, '/not-invited');
  assert.match(landed.html, new RegExp(`<h1\\b[^>]*>${HEADING_REFUSED}</h1>`), 'the usual heading');
  assert.match(landed.text, /Google has not confirmed this email address\./);
  assert.match(landed.text, /Confirm it with Google, then try again\./);
  assert.doesNotMatch(landed.text, /Fledge is open by invitation for now\./);
  assert.doesNotMatch(landed.text, /If you were invited/);
  assert.ok(landed.text.includes(`Signed in as ${who.email}`));
  assert.deepEqual(await peopleWith(who.email), [], 'no person record');
  assert.equal(visitor.hasSession(), false, 'no session');
  const refusals = await refusalsOf(who.email);
  assert.equal(refusals.length, 1);
  assert.equal(refusals[0].reason, 'not_verified');
});

test('T17: the daily job removes a refusal record after 30 days (R26)', async () => {
  await ready().rows("insert into refused_sign_ins (email, reason, refused_at) values ('old.seventeen@test.example', 'not_on_list', now() - interval '31 days'), ('new.seventeen@test.example', 'not_on_list', now() - interval '29 days')");
  const reply = await app.runDailyJob();
  assert.equal(reply.status, 200);
  assert.deepEqual(await refusalsOf('old.seventeen@test.example'), [], 'the 31 day old record is gone');
  assert.equal((await refusalsOf('new.seventeen@test.example')).length, 1, 'the 29 day old record stays');
  assert.doesNotMatch(await reply.text(), /@|\d/, 'the job says nothing about what it removed');
  assert.ok(existsSync('vercel.json'), 'the schedule is in vercel.json');
  const { crons } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const job = crons.find((c) => c.path === '/api/jobs/remove-old-refusals');
  assert.match(job.schedule, /^\d+ \d+ \* \* \*$/, 'it runs once every day');
});

test('T26: the daily job runs only for a request that carries its secret (R34)', async () => {
  await ready().rows("insert into refused_sign_ins (email, reason, refused_at) values ('old.twenty-six@test.example', 'not_on_list', now() - interval '31 days'), ('new.twenty-six@test.example', 'not_on_list', now() - interval '29 days')");
  const refusedWays = { 'no header': null, 'a wrong value': `Bearer ${randomBytes(24).toString('hex')}`, 'an empty value': 'Bearer ', 'the word alone': 'Bearer' };
  for (const [way, authorization] of Object.entries(refusedWays)) {
    const reply = await app.runDailyJob(authorization);
    assert.equal(reply.status, 401, `with ${way} the request is refused`);
    assert.doesNotMatch(await reply.text(), /@|\d/, 'and the reply says nothing');
    assert.equal((await refusalsOf('old.twenty-six@test.example')).length, 1, `with ${way} nothing is removed`);
  }
  const reply = await app.runDailyJob();
  assert.equal(reply.status, 200, 'with the right value the job runs');
  assert.deepEqual(await refusalsOf('old.twenty-six@test.example'), [], 'the 31 day old record is gone');
  assert.equal((await refusalsOf('new.twenty-six@test.example')).length, 1, 'the 29 day old record stays');
});

test('T18: the sign-in button asks Google for the basic profile and the address only (R2)', async () => {
  const signIn = await ready().visitor().open('/sign-in');
  assert.match(signIn.html, /<form\b[^>]*action="\/sign-in\/google"[^>]*method="post"|<form\b[^>]*method="post"[^>]*action="\/sign-in\/google"/i);
  const { status, google } = await app.visitor().pressSignIn();
  assert.equal(status, 303);
  assert.equal(google.origin + google.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.deepEqual(google.searchParams.get('scope').split(' ').sort(), ['email', 'openid', 'profile']);
  assert.equal(google.searchParams.get('response_type'), 'code');
  assert.equal(google.searchParams.get('redirect_uri'), `${app.origin}/api/auth/callback/google`);
  assert.equal(google.searchParams.get('access_type'), null, 'it asks for no lasting access');
  assert.equal(google.searchParams.get('include_granted_scopes'), null, 'and for nothing granted before');
  assert.equal(google.searchParams.get('prompt'), null);
});

test('T19: "Use another account" asks Google to show the account chooser (R16)', async () => {
  const visitor = ready().visitor();
  const { landed } = await visitor.signIn(person('nineteen'));
  const form = landed.html.match(/<form\b[^>]*action="\/sign-in\/google"[^>]*>[\s\S]*?<\/form>/i)?.[0] ?? '';
  assert.match(form, /Use another account/);
  const field = form.match(/<input\b[^>]*type="hidden"[^>]*>/i)?.[0] ?? '';
  const name = field.match(/name="([^"]+)"/)?.[1];
  const value = field.match(/value="([^"]+)"/)?.[1];
  assert.ok(name && value, 'the button sends one hidden field');
  const { google } = await visitor.pressSignIn({ [name]: value });
  assert.equal(google.searchParams.get('prompt'), 'select_account');
  assert.deepEqual(google.searchParams.get('scope').split(' ').sort(), ['email', 'openid', 'profile']);
});

test('T22: the screens show the name and address the stand-in gave, and nothing fixed (R24)', async () => {
  for (const key of ['twenty-two.a', 'twenty-two.b']) {
    const who = person(key, { name: `Name For ${key}` });
    await ready().invite(who.email);
    const visitor = app.visitor();
    const { landed } = await visitor.signIn(who);
    assert.ok(landed.text.includes(`Signed in as ${who.name}`), 'the welcome screen shows the name Google gave');
    const home = await visitor.open('/');
    assert.ok(home.text.includes(who.name), 'Home shows the name Google gave');
    // The numbers of the three setup steps are the only digits on Home.
    assert.doesNotMatch(home.text.replace(/\b[123]\. /g, ''), /[$€£]|\d/, 'Home shows no figures');
  }
  const refused = person('twenty-two.refused', { email: 'Twenty-Two.Refused@Test.Example' });
  const { landed } = await app.visitor().signIn(refused);
  assert.ok(landed.text.includes('Signed in as Twenty-Two.Refused@Test.Example'), 'the refused screen shows the address as Google gave it');
});

test('T23: taking an address off the list ends its sessions and deletes nothing else (R30, R31)', async () => {
  const who = person('twenty-three');
  const { householdId } = await ready().invite(who.email);
  await app.rows('update households set name = $2 where id = $1', [householdId, 'Test Household Twenty-Three']);
  const visitor = app.visitor();
  await visitor.signIn(who);
  assert.equal((await visitor.open('/')).path, '/');
  const result = await app.uninvite(who.email);
  assert.equal(result.sessionsEnded, 1);
  assert.equal((await visitor.open('/')).path, '/sign-in', 'the open session ended at once');
  const again = await app.visitor().signIn(who);
  assert.equal(again.landed.path, '/not-invited', 'and a new sign-in is refused');
  assert.equal((await refusalsOf(who.email)).at(-1).reason, 'not_on_list');
  assert.deepEqual(await sessionsOf(who.email), []);
  const [stored] = await peopleWith(who.email);
  assert.ok(stored, 'the person record is still there');
  assert.equal((await app.rows('select name from households where id = $1', [householdId]))[0].name, 'Test Household Twenty-Three');
  assert.equal((await app.rows('select 1 from household_members where household_id = $1 and person_id = $2', [householdId, stored.id])).length, 1);
});

test('Home shows the name from Google and the household name once it exists, and nothing else (R24)', async () => {
  const who = person('home');
  const { householdId } = await ready().invite(who.email);
  const visitor = app.visitor();
  await visitor.signIn(who);
  const unnamed = await visitor.open('/');
  assert.equal((unnamed.html.match(/<h1\b/g) ?? []).length, 1);
  assert.ok(unnamed.text.includes(who.name));
  assert.doesNotMatch(unnamed.text, /Test Household/, 'a household with no name shows no name');
  await app.rows('update households set name = $2 where id = $1', [householdId, 'Test Household Home']);
  const named = await visitor.open('/');
  assert.ok(named.text.includes('Test Household Home'));
  const links = [...new Set([...named.html.matchAll(/<a\b[^>]*href="([^"]*)"/gi)].map((m) => m[1]))];
  assert.ok(links.length > 1 && links.every((href) => href.startsWith('/')), 'every link stays inside Fledge');
  for (const href of links) assert.equal((await visitor.open(href)).status, 200, `${href} leads to a page that exists`);
});
