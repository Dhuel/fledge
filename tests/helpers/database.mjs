// A throwaway Postgres database for the tests. It runs on this computer only, in a temporary folder,
// and is removed when the tests end. No hosted database is ever reached.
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

// Starts the database, applies the versioned scripts as the owner, and makes a sign-in account for the app.
// `owner` connects as the database owner. `app` connects as the app does, under the household rules.
export async function startDatabase() {
  const dir = mkdtempSync(join(tmpdir(), 'fledge-test-db-'));
  const port = await freePort();
  // Made fresh for each run and never written down.
  const ownerWord = randomBytes(18).toString('hex');
  const appWord = randomBytes(18).toString('hex');
  const server = new EmbeddedPostgres({ databaseDir: dir, user: 'fledge_owner', password: ownerWord, port, persistent: false, onLog: () => {}, onError: () => {} });
  await server.initialise();
  await server.start();
  const at = `127.0.0.1:${port}/fledge_test`;
  const ownerUrl = `postgres://fledge_owner:${ownerWord}@${at}`;
  const appUrl = `postgres://fledge_web:${appWord}@${at}`;
  let owner = null;
  let app = null;
  const stop = async () => {
    if (app) await app.end().catch(() => {});
    if (owner) await owner.end().catch(() => {});
    await server.stop().catch(() => {});
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    await server.createDatabase('fledge_test');
    owner = new pg.Pool({ connectionString: ownerUrl, max: 4 });
    const setup = await owner.connect();
    try {
      await applyVersions(setup);
      await setup.query(`create role fledge_web login password '${appWord}' in role fledge_app`);
    } finally {
      setup.release();
    }
    app = new pg.Pool({ connectionString: appUrl, max: 4 });
  } catch (error) {
    // A database that could not be set up is stopped, so the tests end and do not wait on it.
    await stop();
    throw error;
  }
  return { owner, app, ownerUrl, appUrl, stop };
}
