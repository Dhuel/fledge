import type { Pool, PoolClient } from 'pg';

export type Household = { id: string; name: string | null };

// What Home needs to know to draw the setup steps. Steps 1 and 2 are not stored as finished:
// each is worked out from whether a name and a saving exist (specification, part 6).
// `ended` is read from the date setup ended (02_Specification/information-entry.md, R45).
export type Setup = { household: Household; hasSaving: boolean; ended: boolean };

// R34: a household name is at most 60 characters.
export const NAME_LIMIT = 60;

// R33 and R34: the words shown beside the field.
export const NAME_MESSAGES = { empty: 'Enter a name for your household.', long: 'Use 60 characters or fewer.' } as const;

export type NameProblem = keyof typeof NAME_MESSAGES;

export type NameResult = { saved: true; first: boolean; name: string } | { saved: false; problem: NameProblem };

// R32 to R34: the app's own check of a typed name. The database checks it again (R37).
// Spaces around the name are removed and are not counted. A character counts once, as the database counts it.
export function readName(typed: string): { name: string } | { problem: NameProblem } {
  const name = typed.trim();
  if (name === '') return { problem: 'empty' };
  if ([...name].length > NAME_LIMIT) return { problem: 'long' };
  return { name };
}

// Runs work for one person. The database is told who is asking for this one transaction,
// and returns or changes only that person's rows. The rule is in the database (access rules).
export async function asPerson<T>(pool: Pool, personId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('fledge.person_id', $1, true)", [personId]);
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

const HOUSEHOLD_OF = 'from households h join household_members m on m.household_id = h.id where m.person_id = $1 order by m.joined_at limit 1';

async function readHousehold(client: PoolClient, personId: string): Promise<Household | null> {
  const { rows } = await client.query(`select h.id, h.name ${HOUSEHOLD_OF}`, [personId]);
  return rows[0] ? { id: rows[0].id, name: rows[0].name } : null;
}

// The household a person belongs to, or null.
// A mistake in the question cannot return another household: the rule is in the database (access rules).
export function householdOf(pool: Pool, personId: string): Promise<Household | null> {
  return asPerson(pool, personId, (client) => readHousehold(client, personId));
}

// R3: the household a person belongs to, whether it has a saving yet, and whether setup has ended.
// Null for a person in no household. The third versioned script makes the savings table, so it always exists.
export function setupOf(pool: Pool, personId: string): Promise<Setup | null> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query(
      `select h.id, h.name, h.setup_ended_at is not null as ended,
         exists (select 1 from public.savings s where s.household_id = h.id) as has ${HOUSEHOLD_OF}`,
      [personId],
    );
    if (!rows[0]) return null;
    return { household: { id: rows[0].id, name: rows[0].name }, hasSaving: rows[0].has === true, ended: rows[0].ended === true };
  });
}

// R30, R39 and R40: names a household for one of its members, and records the save in the same step.
// The app's database account cannot change a household row. It asks the database, which checks who is asking.
// A person who is not a member of the household is refused there, and the refusal is passed on as an error.
export async function nameHousehold(pool: Pool, personId: string, householdId: string, typed: string): Promise<NameResult> {
  const read = readName(typed);
  if ('problem' in read) return { saved: false, problem: read.problem };
  try {
    const before = await asPerson(pool, personId, async (client) => {
      const { rows } = await client.query('select name_household($1, $2) as before', [householdId, read.name]);
      return rows[0].before as string | null;
    });
    return { saved: true, first: before === null, name: read.name };
  } catch (error) {
    // The database's own rules, for a name the check above let through.
    const refused = error as { code?: string; constraint?: string; message?: string };
    if (refused.code === '23514') return { saved: false, problem: refused.constraint === 'households_name_length' ? 'long' : 'empty' };
    throw error;
  }
}
