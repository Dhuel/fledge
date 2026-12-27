import type { Pool } from 'pg';
import { SAVING_MESSAGES, goalRefusalFrom, readBalance, readEntryName, readGoal, readSaving, savingProblemsFrom } from './entries.ts';
import type { BalanceProblems, BalanceTyped, GoalProblems, GoalTyped, SavingProblems, SavingTyped } from './entries.ts';
import { asPerson } from './households.ts';

// The five saves made after setup, and the dismissal of the line that confirms setup.
// The R numbers point at 02_Specification/home-set-up.md.
// The app's database account cannot write to the tables. It asks the database for each save, which checks who is asking.
// R90: each value is checked here first, with the checks of steps 2 and 3, and again by the database.

const IDENTIFIER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Whether a piece of an address or a form field has the shape of an identifier. Anything else names nothing (R53).
export const isIdentifier = (text: string): boolean => IDENTIFIER.test(text);

type Refused = { code?: string; constraint?: string };
// The database's answer when the household has no such saving or goal, or the goal picked is not its own.
const isMissing = (error: unknown): boolean => ['P0002', '23503'].includes((error as Refused).code ?? '');

export type SavedSaving = { id: string; name: string; goalId: string | null };

// R44 and R53: one saving of the household, with the goal it counts toward. Null for any other saving.
export function savingOf(pool: Pool, personId: string, householdId: string, savingId: string): Promise<SavedSaving | null> {
  if (!isIdentifier(savingId)) return Promise.resolve(null);
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query(
      `select s.id, s.name, l.goal_id from public.savings s left join public.goal_savings l on l.saving_id = s.id
       where s.id = $2 and s.household_id = $1`,
      [householdId, savingId],
    );
    return rows[0] ? { id: rows[0].id, name: rows[0].name, goalId: rows[0].goal_id ?? null } : null;
  });
}

export type SavedGoal = { id: string; name: string; target: string; date: string };

// R45 and R53: one goal of the household, with its saved values. Null for any other goal.
export function goalOf(pool: Pool, personId: string, householdId: string, goalId: string): Promise<SavedGoal | null> {
  if (!isIdentifier(goalId)) return Promise.resolve(null);
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query('select id, name, target_amount::text as target, target_date::text as date from public.goals where id = $2 and household_id = $1', [householdId, goalId]);
    return rows[0] ? { id: rows[0].id, name: rows[0].name, target: rows[0].target, date: rows[0].date } : null;
  });
}

export type GoalToPick = { id: string; name: string };

// R57: each goal of the household by name, in the order Home uses.
export function goalsToPick(pool: Pool, personId: string, householdId: string): Promise<GoalToPick[]> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query('select id, name from public.goals where household_id = $1 order by created_at, id', [householdId]);
    return rows.map((row) => ({ id: row.id, name: row.name }));
  });
}

export type SavingToTick = { id: string; name: string; taken: boolean; ticked: boolean };

// R79, R80 and R85: each saving of the household by name, in the order Home uses.
// `ticked` says it counts toward the goal being edited. `taken` says it counts toward another goal, and cannot be ticked.
// For a new goal, `goalId` is null, and every saving that has a goal is taken.
export function savingsToPickFor(pool: Pool, personId: string, householdId: string, goalId: string | null): Promise<SavingToTick[]> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query(
      `select s.id, s.name, l.goal_id from public.savings s left join public.goal_savings l on l.saving_id = s.id
       where s.household_id = $1 order by s.created_at, s.id`,
      [householdId],
    );
    return rows.map((row) => ({ id: row.id, name: row.name, taken: row.goal_id !== null && row.goal_id !== goalId, ticked: row.goal_id !== null && row.goal_id === goalId }));
  });
}

// A save that named a saving or a goal the household does not have. Nothing was saved.
type Missing = { saved: false; missing: true };

export type AddSavingResult = { saved: true } | { saved: false; problems: SavingProblems } | Missing;

// R60 to R62: adds a saving with its first balance and its goal, in one step. `goal` is empty for "No goal yet".
export async function addSaving(pool: Pool, personId: string, householdId: string, typed: SavingTyped, goal: string): Promise<AddSavingResult> {
  const read = readSaving(typed);
  if ('problems' in read) return { saved: false, problems: read.problems };
  if (goal !== '' && !isIdentifier(goal)) return { saved: false, missing: true };
  try {
    await asPerson(pool, personId, (client) => client.query('select add_saving($1, $2, $3::numeric, $4::date, $5::uuid)', [householdId, read.values.name, read.values.amount, read.values.date, goal === '' ? null : goal]));
    return { saved: true };
  } catch (error) {
    const problems = savingProblemsFrom(error);
    if (problems) return { saved: false, problems };
    if (isMissing(error)) return { saved: false, missing: true };
    throw error;
  }
}

export type BalanceResult = { saved: true; added: boolean } | { saved: false; problems: BalanceProblems } | Missing;

// R66 to R69: adds a balance to a saving. `added` is false when the amount and the date were those of the current amount (R68).
export async function addBalance(pool: Pool, personId: string, householdId: string, savingId: string, typed: BalanceTyped): Promise<BalanceResult> {
  const read = readBalance(typed);
  if ('problems' in read) return { saved: false, problems: read.problems };
  if (!isIdentifier(savingId)) return { saved: false, missing: true };
  try {
    const added = await asPerson(pool, personId, async (client) => {
      const { rows } = await client.query('select add_balance($1, $2, $3::numeric, $4::date) as added', [householdId, savingId, read.values.amount, read.values.date]);
      return rows[0].added === true;
    });
    return { saved: true, added };
  } catch (error) {
    const problems = savingProblemsFrom(error);
    if (problems) {
      const { amount, date } = problems;
      return { saved: false, problems: { ...(amount ? { amount } : {}), ...(date ? { date } : {}) } };
    }
    if (isMissing(error)) return { saved: false, missing: true };
    throw error;
  }
}

export type ChangeSavingResult = { saved: true } | { saved: false; problems: { name?: string } } | Missing;

// R74 to R76: renames a saving and sets the goal it counts toward. `goal` is empty for "No goal yet".
export async function changeSaving(pool: Pool, personId: string, householdId: string, savingId: string, typedName: string, goal: string | null): Promise<ChangeSavingResult> {
  const name = readEntryName(typedName);
  if ('problem' in name) return { saved: false, problems: { name: SAVING_MESSAGES[name.problem] } };
  const picked = goal === null || goal === '' ? null : goal;
  if (!isIdentifier(savingId) || (picked !== null && !isIdentifier(picked))) return { saved: false, missing: true };
  try {
    await asPerson(pool, personId, (client) => client.query('select change_saving($1, $2, $3, $4::uuid)', [householdId, savingId, name.name, picked]));
    return { saved: true };
  } catch (error) {
    const problems = savingProblemsFrom(error);
    if (problems?.name) return { saved: false, problems: { name: problems.name } };
    if (isMissing(error)) return { saved: false, missing: true };
    throw error;
  }
}

// `taken`: a ticked saving came to count toward another goal before this save, and nothing was saved (R88).
export type GoalSaveResult = { saved: true } | { saved: false; problems: GoalProblems } | { saved: false; taken: true } | Missing;

// Only savings of the household are sent on. The database refuses any other, and a saving that has another goal (R80).
async function ownSavings(pool: Pool, personId: string, householdId: string, ticked: string[]): Promise<string[]> {
  const own = new Set((await savingsToPickFor(pool, personId, householdId, null)).map((saving) => saving.id));
  return [...new Set(ticked)].filter((id) => own.has(id));
}

// R81 and R83: adds a goal with its ticked savings, in one step.
export async function addGoal(pool: Pool, personId: string, householdId: string, typed: GoalTyped, ticked: string[]): Promise<GoalSaveResult> {
  const read = readGoal(typed);
  if ('problems' in read) return { saved: false, problems: read.problems };
  const savings = await ownSavings(pool, personId, householdId, ticked);
  try {
    await asPerson(pool, personId, (client) => client.query('select add_goal($1, $2, $3::numeric, $4::date, $5::uuid[])', [householdId, read.values.name, read.values.target, read.values.date, savings]));
    return { saved: true };
  } catch (error) {
    const refused = goalRefusalFrom(error);
    if (refused) return refused;
    throw error;
  }
}

// R86 to R88: changes a goal. Each ticked saving counts toward it, and each one not ticked no longer does.
// R87: the target date the goal already has is accepted while it is unchanged, even once it has passed.
export async function changeGoal(pool: Pool, personId: string, householdId: string, goalId: string, typed: GoalTyped, ticked: string[]): Promise<GoalSaveResult> {
  const saved = await goalOf(pool, personId, householdId, goalId);
  if (!saved) return { saved: false, missing: true };
  const read = readGoal(typed, new Date(), saved.date);
  if ('problems' in read) return { saved: false, problems: read.problems };
  const savings = await ownSavings(pool, personId, householdId, ticked);
  try {
    await asPerson(pool, personId, (client) => client.query('select change_goal($1, $2, $3, $4::numeric, $5::date, $6::uuid[])', [householdId, goalId, read.values.name, read.values.target, read.values.date, savings]));
    return { saved: true };
  } catch (error) {
    const refused = goalRefusalFrom(error);
    if (refused) return refused;
    if (isMissing(error)) return { saved: false, missing: true };
    throw error;
  }
}

// R12 to R14: dismisses the line that confirms setup, for this member only.
// It returns false when the member had already dismissed it. Nothing is written in the record of changes (R96).
export function dismissSetupLine(pool: Pool, personId: string, householdId: string): Promise<boolean> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query('select dismiss_setup_line($1) as dismissed', [householdId]);
    return rows[0].dismissed === true;
  });
}
