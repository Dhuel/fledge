import type { Pool } from 'pg';
import { NAME_LIMIT, asPerson } from './households.ts';

// The first saving, the first goal and the end of setup.
// The R numbers point at 02_Specification/information-entry.md.

// R16, R17, R19 to R22: the words shown beside a field of the step 2 form.
export const SAVING_MESSAGES = {
  nameEmpty: 'Enter a name for the saving.',
  nameLong: 'Use 60 characters or fewer.',
  amount: 'Enter an amount. Use numbers only.',
  amountBig: 'Enter an amount under 1 billion.',
  date: 'Enter the date the amount was true.',
  dateRange: 'Use today or an earlier date.',
} as const;

// R41, R43 and R44: the words shown beside a field of the step 3 form.
export const GOAL_MESSAGES = {
  nameEmpty: 'Enter a name for the goal.',
  nameLong: 'Use 60 characters or fewer.',
  target: 'Enter a target amount. Use numbers only.',
  targetZero: 'Enter a target above zero.',
  targetBig: 'Enter an amount under 1 billion.',
  date: 'Enter a target date.',
  datePast: 'Use a date after today.',
} as const;

// R22: the earliest date a balance may carry.
export const EARLIEST_DAY = '1900-01-01';

export type SavingTyped = { name: string; amount: string; date: string };
export type SavingValues = { name: string; amount: string; date: string };
export type SavingProblems = { name?: string; amount?: string; date?: string };

export type BalanceTyped = { amount: string; date: string };
export type BalanceValues = { amount: string; date: string };
export type BalanceProblems = { amount?: string; date?: string };

export type GoalTyped = { name: string; target: string; date: string };
export type GoalValues = { name: string; target: string; date: string };
export type GoalProblems = { name?: string; target?: string; date?: string };

// R18 and R20: an amount is digits, with an optional point and up to two digits after it.
// Commas are accepted only between thousands, and are removed. A sign, a letter or a third place is refused.
// The amount is kept as text with two places, so no figure is ever rounded by the app (R59).
export function readAmount(typed: string): { amount: string } | { problem: 'invalid' | 'big' } {
  const text = typed.trim();
  const found = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/.exec(text);
  if (!found) return { problem: 'invalid' };
  const whole = found[1].replace(/,/g, '').replace(/^0+(?=\d)/, '');
  // 1 billion has ten digits. Anything that long is 1 billion or more.
  if (whole.length > 9) return { problem: 'big' };
  return { amount: `${whole}.${(found[2] ?? '').padEnd(2, '0')}` };
}

// R21: a date as the browser's date picker sends it, year first. A date that does not exist is refused.
export function readDay(typed: string): string | null {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typed.trim());
  if (!found) return null;
  const [year, month, day] = [Number(found[1]), Number(found[2]), Number(found[3])];
  const made = new Date(Date.UTC(year, month - 1, day));
  made.setUTCFullYear(year);
  if (made.getUTCFullYear() !== year || made.getUTCMonth() !== month - 1 || made.getUTCDate() !== day) return null;
  return found[0];
}

// A day counted from today on the clock every copy of the app shares. Dates written year first sort as text.
export function dayFromToday(days: number, now: Date = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)).toISOString().slice(0, 10);
}

// R16 and R17, for a saving or a goal: the spaces around a name are removed and are not counted.
export function readEntryName(typed: string): { name: string } | { problem: 'nameEmpty' | 'nameLong' } {
  const name = typed.trim();
  if (name === '') return { problem: 'nameEmpty' };
  if ([...name].length > NAME_LIMIT) return { problem: 'nameLong' };
  return { name };
}

// R18 to R23: the app's own check of an amount and the date it was true. The balance form after setup uses it alone.
export function readBalance(typed: BalanceTyped, now: Date = new Date()): { values: BalanceValues } | { problems: BalanceProblems } {
  const problems: BalanceProblems = {};
  const amount = readAmount(typed.amount);
  if ('problem' in amount) problems.amount = amount.problem === 'big' ? SAVING_MESSAGES.amountBig : SAVING_MESSAGES.amount;
  const date = readDay(typed.date);
  if (date === null) problems.date = SAVING_MESSAGES.date;
  // R23: one day of margin, so no time zone is refused its own today.
  else if (date > dayFromToday(1, now) || date < EARLIEST_DAY) problems.date = SAVING_MESSAGES.dateRange;
  if ('problem' in amount || date === null || problems.date) return { problems };
  return { values: { amount: amount.amount, date } };
}

// R16 to R23: the app's own check of the step 2 form. The database checks each value again (R52).
// Every problem is returned at once, each for its own field (R50).
export function readSaving(typed: SavingTyped, now: Date = new Date()): { values: SavingValues } | { problems: SavingProblems } {
  const problems: SavingProblems = {};
  const name = readEntryName(typed.name);
  if ('problem' in name) problems.name = SAVING_MESSAGES[name.problem];
  const balance = readBalance(typed, now);
  if ('problems' in balance) Object.assign(problems, balance.problems);
  if ('problem' in name || 'problems' in balance) return { problems };
  return { values: { name: name.name, ...balance.values } };
}

// R41 to R44: the app's own check of the step 3 form.
// The target date is checked here and not by the table, because a goal's date passes as time goes on (part 6).
// `savedDate` is the date a goal already has. It is accepted while it is unchanged, even once it has passed (home-set-up.md, R87).
export function readGoal(typed: GoalTyped, now: Date = new Date(), savedDate: string | null = null): { values: GoalValues } | { problems: GoalProblems } {
  const problems: GoalProblems = {};
  const name = readEntryName(typed.name);
  if ('problem' in name) problems.name = GOAL_MESSAGES[name.problem];
  const target = readAmount(typed.target);
  if ('problem' in target) problems.target = target.problem === 'big' ? GOAL_MESSAGES.targetBig : GOAL_MESSAGES.target;
  else if (target.amount === '0.00') problems.target = GOAL_MESSAGES.targetZero;
  const date = readDay(typed.date);
  if (date === null) problems.date = GOAL_MESSAGES.date;
  else if (date <= dayFromToday(0, now) && date !== savedDate) problems.date = GOAL_MESSAGES.datePast;
  if ('problem' in name || 'problem' in target || date === null || problems.target || problems.date) return { problems };
  return { values: { name: name.name, target: target.amount, date } };
}

export type FirstSaving = { name: string; amount: string; date: string };

// R25 and R26: the first saving of a household, with its current amount and the date that amount was true.
// The current amount is the balance with the latest date. Between two with the same date, it is the one entered last.
// The amount comes back as text with two places, and the date year first, so neither passes through a clock or a rounding.
export function firstSavingOf(pool: Pool, personId: string, householdId: string): Promise<FirstSaving | null> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query(
      `select s.name, b.amount::text as amount, b.true_on::text as date
       from public.savings s
       left join lateral (
         select amount, true_on from public.saving_balances
         where saving_id = s.id order by true_on desc, entered_at desc, id desc limit 1
       ) b on true
       where s.household_id = $1 order by s.created_at, s.id limit 1`,
      [householdId],
    );
    return rows[0] ? { name: rows[0].name, amount: rows[0].amount ?? '', date: rows[0].date ?? '' } : null;
  });
}

export type SavingToPick = { id: string; name: string; taken: boolean };

// R34 and R36: each saving of a household by name, oldest first, and whether it already counts toward a goal.
export function savingsToPick(pool: Pool, personId: string, householdId: string): Promise<SavingToPick[]> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query(
      `select s.id, s.name, exists (select 1 from public.goal_savings g where g.saving_id = s.id) as taken
       from public.savings s where s.household_id = $1 order by s.created_at, s.id`,
      [householdId],
    );
    return rows.map((row) => ({ id: row.id, name: row.name, taken: row.taken === true }));
  });
}

type Refused = { code?: string; constraint?: string };

// The database's own rules, for a value the app's check let through. Each is shown beside its field.
export function savingProblemsFrom(error: unknown): SavingProblems | null {
  const refused = error as Refused;
  if (refused.code !== '23514') return null;
  if (refused.constraint === 'savings_name_length') return { name: SAVING_MESSAGES.nameLong };
  if (refused.constraint === 'savings_name_not_empty') return { name: SAVING_MESSAGES.nameEmpty };
  if (refused.constraint === 'saving_balances_true_on_range') return { date: SAVING_MESSAGES.dateRange };
  if (refused.constraint === 'saving_balances_amount_range') return { amount: SAVING_MESSAGES.amount };
  return null;
}

export type SavingResult = { saved: true; added: boolean } | { saved: false; problems: SavingProblems };

// R14, R24, R56 and R57: adds a household's first saving and its first balance for one of its members.
// The app's database account cannot write to the tables. It asks the database, which checks who is asking.
// `added` is false when the household already had a saving, and then nothing was added (R24).
export async function addFirstSaving(pool: Pool, personId: string, householdId: string, typed: SavingTyped): Promise<SavingResult> {
  const read = readSaving(typed);
  if ('problems' in read) return { saved: false, problems: read.problems };
  try {
    const made = await asPerson(pool, personId, async (client) => {
      const { rows } = await client.query('select add_first_saving($1, $2, $3::numeric, $4::date) as made', [householdId, read.values.name, read.values.amount, read.values.date]);
      return rows[0].made as string | null;
    });
    return { saved: true, added: made !== null };
  } catch (error) {
    const problems = savingProblemsFrom(error);
    if (problems) return { saved: false, problems };
    throw error;
  }
}

// R27 to R30: renames the first saving, and adds a balance when the amount or the date changed.
// `added` says whether a balance was added.
export async function changeFirstSaving(pool: Pool, personId: string, householdId: string, typed: SavingTyped): Promise<SavingResult> {
  const read = readSaving(typed);
  if ('problems' in read) return { saved: false, problems: read.problems };
  try {
    const added = await asPerson(pool, personId, async (client) => {
      const { rows } = await client.query('select change_first_saving($1, $2, $3::numeric, $4::date) as added', [householdId, read.values.name, read.values.amount, read.values.date]);
      return rows[0].added === true;
    });
    return { saved: true, added };
  } catch (error) {
    const problems = savingProblemsFrom(error);
    if (problems) return { saved: false, problems };
    throw error;
  }
}

export type GoalResult =
  | { saved: true; made: boolean }
  | { saved: false; problems: GoalProblems }
  // R36: a ticked saving came to count toward another goal before this save. Nothing was saved.
  | { saved: false; taken: true };

// R38 and R45: adds the first goal with its ticked savings and ends setup, for one member of the household.
// `made` is false when setup had already ended, and then nothing was saved (R46).
// Only savings of the household are sent on. The database refuses any other, and a saving that has a goal (R36).
export async function setFirstGoal(pool: Pool, personId: string, householdId: string, typed: GoalTyped, ticked: string[]): Promise<GoalResult> {
  const read = readGoal(typed);
  if ('problems' in read) return { saved: false, problems: read.problems };
  const own = new Set((await savingsToPick(pool, personId, householdId)).map((saving) => saving.id));
  const savings = [...new Set(ticked)].filter((id) => own.has(id));
  try {
    const made = await asPerson(pool, personId, async (client) => {
      const { rows } = await client.query('select set_first_goal($1, $2, $3::numeric, $4::date, $5::uuid[]) as made', [householdId, read.values.name, read.values.target, read.values.date, savings]);
      return rows[0].made as string | null;
    });
    return { saved: true, made: made !== null };
  } catch (error) {
    const refused = goalRefusalFrom(error);
    if (refused) return refused;
    throw error;
  }
}

// The database's own rules for a goal, for a value the app's check let through.
// R36: a ticked saving that came to count toward another goal is refused by the table, and nothing is saved.
export function goalRefusalFrom(error: unknown): { saved: false; problems: GoalProblems } | { saved: false; taken: true } | null {
  const refused = error as Refused;
  if (refused.code === '23505' && refused.constraint === 'goal_savings_pkey') return { saved: false, taken: true };
  if (refused.code === '23514' && refused.constraint === 'goals_name_length') return { saved: false, problems: { name: GOAL_MESSAGES.nameLong } };
  if (refused.code === '23514' && refused.constraint === 'goals_name_not_empty') return { saved: false, problems: { name: GOAL_MESSAGES.nameEmpty } };
  if (refused.code === '23514' && refused.constraint === 'goals_target_amount_range') return { saved: false, problems: { target: GOAL_MESSAGES.targetZero } };
  return null;
}

// R39 and R45: ends setup with no goal, for one member of the household, and records the skip.
// It returns false when setup had already ended, and then nothing changed (R46).
export function skipFirstGoal(pool: Pool, personId: string, householdId: string): Promise<boolean> {
  return asPerson(pool, personId, async (client) => {
    const { rows } = await client.query('select skip_first_goal($1) as ended', [householdId]);
    return rows[0].ended === true;
  });
}
