// Applies the versioned database scripts in db/versions, in order, each one once.
// The database is named by DATABASE_URL in the terminal that runs this, and it is never written in a file.
// Use the database owner's account: the scripts make tables and grant the app its permissions.
//
//   node scripts/db-apply.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const VERSIONS_DIR = 'db/versions';

// The scripts on disk, oldest first. A name is three digits, a dash and a few words.
export function versionFiles(dir = VERSIONS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => /^\d{3}-[a-z0-9-]+\.sql$/.test(name)).sort();
}

// Runs every script the database has not had yet. Each one runs whole or not at all.
export async function applyVersions(client, dir = VERSIONS_DIR) {
  await client.query('create table if not exists schema_versions (version text primary key, applied_at timestamptz not null default now())');
  const { rows } = await client.query('select version from schema_versions');
  const have = new Set(rows.map((row) => row.version));
  const applied = [];
  for (const name of versionFiles(dir)) {
    if (have.has(name)) continue;
    await client.query('begin');
    try {
      await client.query(readFileSync(join(dir, name), 'utf8'));
      await client.query('insert into schema_versions (version) values ($1)', [name]);
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw new Error(`${name} was not applied: ${error.message}`);
    }
    applied.push(name);
  }
  return applied;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set in this terminal. Set it to the database owner\'s connection, then run this again.');
    process.exit(1);
  }
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const applied = await applyVersions(client);
    console.log(applied.length ? `Applied: ${applied.join(', ')}.` : 'Nothing to apply. The database is up to date.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}
