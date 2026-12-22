import pg from 'pg';

// One set of database connections for the whole app, made on first use.
// The address comes from DATABASE_URL and is never written in the repository (R21).
type Kept = { pool: pg.Pool; url: string };
const store = globalThis as typeof globalThis & { fledgePool?: Kept };

export function getPool(): pg.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. See docs/SETTINGS.md.');
  if (!store.fledgePool || store.fledgePool.url !== url) {
    store.fledgePool = { pool: new pg.Pool({ connectionString: url, max: 5 }), url };
  }
  return store.fledgePool.pool;
}

export async function closePool(): Promise<void> {
  const kept = store.fledgePool;
  store.fledgePool = undefined;
  if (kept) await kept.pool.end();
}
