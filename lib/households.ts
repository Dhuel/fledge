import type { Pool } from 'pg';

export type Household = { id: string; name: string | null };

// The household a person belongs to, or null.
// The database is told who is asking for this one transaction, and returns only that person's rows.
// A mistake in the question cannot return another household: the rule is in the database (access rules).
export async function householdOf(pool: Pool, personId: string): Promise<Household | null> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('fledge.person_id', $1, true)", [personId]);
    const { rows } = await client.query(
      'select h.id, h.name from households h join household_members m on m.household_id = h.id where m.person_id = $1 order by m.joined_at limit 1',
      [personId],
    );
    await client.query('commit');
    return rows[0] ? { id: rows[0].id, name: rows[0].name } : null;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
