// A throwaway Postgres database for the tests. It runs on this computer only, in a temporary folder,
// and is removed when the tests end. No hosted database is ever reached.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { applyVersions } from '../../scripts/db-apply.mjs';

function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => done(port)); });
  });
}

// How long one try at starting the database may take. A start usually takes a few seconds.
const START_LIMIT_MS = 60_000;

// Runs one try: sets the database up and starts it. It ends in one of three ways, whichever comes first:
// the database answers, its program ends before it is ready, or the time limit passes.
// The library alone waits forever in the second case when a worker it left behind keeps its output open.
function oneTry(server, limitMs) {
  return new Promise((done, fail) => {
    let watching = null;
    const timer = setTimeout(() => finish(fail, new Error(`it gave no answer in ${Math.round(limitMs / 1000)} seconds`)), limitMs);
    const watch = setInterval(() => {
      const program = server.process;
      if (!program || program === watching) return;
      watching = program;
      if (program.exitCode !== null && program.exitCode !== undefined) finish(fail, new Error(`its program ended before it was ready (code ${program.exitCode})`));
      else program.once('exit', (code) => finish(fail, new Error(`its program ended before it was ready (code ${code})`)));
    }, 20);
    function finish(how, value) {
      clearTimeout(timer);
      clearInterval(watch);
      how(value);
    }
    (async () => { await server.initialise(); await server.start(); })().then(
      () => finish(done),
      (error) => finish(fail, error instanceof Error ? error : new Error('its program ended before it was ready')),
    );
  });
}

// Starts a database with a time limit, and tries once more before giving up.
// `make` returns a fresh try: the server, a way to read what its program wrote, and a way to clear it away.
// A failure says what happened on each try and what to look at, so the check ends with an error and never waits.
export async function startWithLimit(make, { limitMs = START_LIMIT_MS, tries = 2 } = {}) {
  const failures = [];
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    const made = await make();
    try {
      await oneTry(made.server, limitMs);
      return made;
    } catch (error) {
      const said = made.log().trim().split(/\r?\n/).slice(-6).join(' | ');
      failures.push(`Try ${attempt}: ${error.message}.${said ? ` Its last output: ${said}` : ' It wrote no output.'}`);
      await made.discard();
    }
  }
  throw new Error(
    `The test database did not start (${tries} tries, ${Math.round(limitMs / 1000)} seconds each). ${failures.join(' ')} `
    + 'What to look at: a postgres program left running by an earlier test run that was stopped, and free space in the temporary folder. Stop the leftover program, then run the tests again.',
  );
}

// Ends the workers a database program left behind. On Windows a worker can outlive the program.
// It is found by the program that started it, and it is allowed to be gone already.
function endWorkers(program) {
  if (!program?.pid || process.platform !== 'win32') return;
  const find = `Get-CimInstance Win32_Process -Filter "ParentProcessId=${program.pid} AND Name='postgres.exe'" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`;
  try { execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', find], { stdio: 'ignore', timeout: 15_000 }); } catch { /* nothing left to stop */ }
}

// Lets go of a database program's input and output.
// A worker left behind keeps that output open, and a test process cannot end while it holds it.
// This was the cause of a check that waited forever with every test already passed.
export function letGo(program) {
  if (!program) return;
  for (const stream of [program.stdin, program.stdout, program.stderr]) {
    try { stream?.destroy(); } catch { /* already closed */ }
  }
  try { program.unref?.(); } catch { /* already ended */ }
}

// Asks the database to stop, and gives up waiting after a limit.
// The library waits for the program to end, which never comes if it had already ended.
export function stopWithLimit(server, limitMs = 15_000) {
  return new Promise((done) => {
    const timer = setTimeout(done, limitMs);
    Promise.resolve().then(() => server.stop()).catch(() => {}).then(() => { clearTimeout(timer); done(); });
  });
}

// Ends a database program that did not start, and the workers it left behind, then removes its folder.
// Every step is allowed to fail: this runs only on the way to reporting an error.
async function clearAway(server, dir) {
  const program = server.process;
  endWorkers(program);
  try { program?.kill(); } catch { /* already ended */ }
  letGo(program);
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* the folder is temporary, and the system clears it */ }
}

// Prints what ends a test file from outside its tests, so a run on GitHub shows the cause. It changes nothing else.
let watching = false;
function printWhatEndsTheFile() {
  if (watching) return;
  watching = true;
  process.on('uncaughtExceptionMonitor', (error, origin) => console.error(`The test file is ending on an error outside its tests (${origin}):`, error));
}

// A connection the database drops raises an error on its pool. While the tests run, that still fails the file.
// Once the database is being stopped, a dropped connection is expected: it is printed and goes no further.
// `isStopping` answers whether the stop has begun. Whatever is caught is always printed.
export function watchPool(pool, name, isStopping, print = console.error) {
  pool.on('error', (error) => {
    const stopping = isStopping();
    print(`The ${name} test connection raised an error${stopping ? ' while the database was stopping' : ''}:`, error);
    if (!stopping) throw error;
  });
}

// Starts the database, applies the versioned scripts as the owner, and makes a sign-in account for the app.
// `owner` connects as the database owner. `app` connects as the app does, under the household rules.
export async function startDatabase() {
  // Made fresh for each run and never written down.
  const ownerWord = randomBytes(18).toString('hex');
  const appWord = randomBytes(18).toString('hex');
  const { server, dir, port } = await startWithLimit(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fledge-test-db-'));
    const port = await freePort();
    let written = '';
    const keep = (message) => { written = (written + String(message?.message ?? message)).slice(-4000); };
    const server = new EmbeddedPostgres({ databaseDir: dir, user: 'fledge_owner', password: ownerWord, port, persistent: false, onLog: keep, onError: keep });
    return { server, dir, port, log: () => written, discard: () => clearAway(server, dir) };
  });
  const at = `127.0.0.1:${port}/fledge_test`;
  const ownerUrl = `postgres://fledge_owner:${ownerWord}@${at}`;
  const appUrl = `postgres://fledge_web:${appWord}@${at}`;
  let owner = null;
  let app = null;
  let stopping = false;
  printWhatEndsTheFile();
  const watch = (pool, name) => watchPool(pool, name, () => stopping);
  const stop = async () => {
    stopping = true;
    if (app) await app.end().catch(() => {});
    if (owner) await owner.end().catch(() => {});
    const program = server.process;
    await stopWithLimit(server);
    endWorkers(program);
    letGo(program);
    // A folder the database has not let go of yet must not fail a test file whose tests passed.
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the folder is temporary, and the system clears it */ }
  };
  try {
    await server.createDatabase('fledge_test');
    owner = new pg.Pool({ connectionString: ownerUrl, max: 4 });
    watch(owner, 'owner');
    const setup = await owner.connect();
    try {
      await applyVersions(setup);
      await setup.query(`create role fledge_web login password '${appWord}' in role fledge_app`);
    } finally {
      setup.release();
    }
    app = new pg.Pool({ connectionString: appUrl, max: 4 });
    watch(app, 'app');
  } catch (error) {
    // A database that could not be set up is stopped, so the tests end and do not wait on it.
    await stop();
    throw error;
  }
  return { owner, app, ownerUrl, appUrl, stop };
}
