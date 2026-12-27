import type { Pool } from 'pg';
import { asPerson } from './households.ts';

// What Home once set up shows: each saving, each goal and the three tiles.
// The R numbers point at 02_Specification/home-set-up.md.
// R41: nothing here is stored. Every total, share and count is worked out when Home is shown.

// A saving as its row shows it. `amount` and `date` are its current amount and the date that amount was true (R16).
// `by` is the name Google gave the member who entered that balance (R27). It is null when that person is gone.
export type HomeSaving = { id: string; name: string; amount: string; date: string; by: string | null; enteredAt: Date | null; goalId: string | null; goalName: string | null };

export type GoalRow = { id: string; name: string; target: string; date: string };

// A goal as its row shows it (R31 to R35). `percent` is the share of the target that is saved, from 0 to 100.
export type HomeGoal = GoalRow & { saved: string; needed: string; percent: number };

// The three tiles (R15 to R21). `needed` is null when the household has no goal (R19).
export type Tiles = { total: string; savings: number; needed: string | null; goals: number; lastDate: string | null; lastBy: string | null };

export type Home = { savings: HomeSaving[]; goals: HomeGoal[]; tiles: Tiles; lineDismissed: boolean };

// An amount is kept as text with two places and counted in whole cents, so each sum is exact to the cent (R41).
const cents = (amount: string): bigint => { const [whole, part = ''] = amount.split('.'); return BigInt(whole) * 100n + BigInt(part.padEnd(2, '0').slice(0, 2) || '0'); };
const amountOf = (value: bigint): string => `${value / 100n}.${String(value % 100n).padStart(2, '0')}`;

// R39: an amount with "$" in front, commas between thousands, and two places after the point.
export function money(amount: string): string {
  const [whole, part = ''] = amount.split('.');
  return `$${whole.replace(/\B(?=(\d{3})+$)/g, ',')}.${part.padEnd(2, '0').slice(0, 2)}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// R40: a date as a short month, the day and the year. It is read from its text, so no clock or time zone can change it.
export function shortDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return `${MONTHS[month - 1]} ${date}, ${year}`;
}

// R17 to R21 and R33 to R35: the tiles and each goal's figures, from the savings and the goals as read.
export function figuresOf(savings: HomeSaving[], goals: GoalRow[]): { goals: HomeGoal[]; tiles: Tiles } {
  let total = 0n;
  const toward = new Map<string, bigint>();
  let last: HomeSaving | null = null;
  for (const saving of savings) {
    const amount = cents(saving.amount || '0');
    total += amount;
    // R33: the amount saved toward a goal is the current amounts of the savings that count toward it.
    if (saving.goalId !== null) toward.set(saving.goalId, (toward.get(saving.goalId) ?? 0n) + amount);
    if (saving.date === '') continue;
    // R20: the latest date among the current amounts. R21: on one date, the balance entered later.
    const later = last === null || saving.date > last.date || (saving.date === last.date && (saving.enteredAt?.getTime() ?? 0) > (last.enteredAt?.getTime() ?? 0));
    if (later) last = saving;
  }
  let neededInAll = 0n;
  const shown = goals.map((goal) => {
    const target = cents(goal.target);
    const saved = toward.get(goal.id) ?? 0n;
    // R34: the amount still needed is never below zero.
    const needed = saved >= target ? 0n : target - saved;
    neededInAll += needed;
    // R35: the bar is full at most. The share is a whole number of percent, rounded down, so it is full only when the goal is reached.
    const percent = saved >= target ? 100 : Number((saved * 100n) / target);
    return { ...goal, saved: amountOf(saved), needed: amountOf(needed), percent };
  });
  return {
    goals: shown,
    tiles: { total: amountOf(total), savings: savings.length, needed: goals.length ? amountOf(neededInAll) : null, goals: goals.length, lastDate: last?.date ?? null, lastBy: last?.by ?? null },
  };
}

// R2: everything Home once set up shows for one member of a household.
// The database returns only the rows of a household the person belongs to (access rules).
// R23 and R30: the savings and the goals come in the order they were added, oldest first.
export function homeOf(pool: Pool, personId: string, householdId: string): Promise<Home> {
  return asPerson(pool, personId, async (client) => {
    const savings = await client.query(
      `select s.id, s.name, b.amount::text as amount, b.true_on::text as date, b.entered_at, p.name as by, g.id as goal_id, g.name as goal_name
       from public.savings s
       left join lateral (
         select amount, true_on, entered_at, entered_by from public.saving_balances
         where saving_id = s.id order by true_on desc, entered_at desc, id desc limit 1
       ) b on true
       left join public.people p on p.id = b.entered_by
       left join public.goal_savings l on l.saving_id = s.id
       left join public.goals g on g.id = l.goal_id
       where s.household_id = $1 order by s.created_at, s.id`,
      [householdId],
    );
    const goals = await client.query(
      `select id, name, target_amount::text as target, target_date::text as date
       from public.goals where household_id = $1 order by created_at, id`,
      [householdId],
    );
    // R13: the dismissal is the member's own.
    const member = await client.query('select setup_line_dismissed_at is not null as dismissed from public.household_members where household_id = $1 and person_id = $2', [householdId, personId]);
    const rows: HomeSaving[] = savings.rows.map((row) => ({ id: row.id, name: row.name, amount: row.amount ?? '', date: row.date ?? '', by: row.by ?? null, enteredAt: row.entered_at ?? null, goalId: row.goal_id ?? null, goalName: row.goal_name ?? null }));
    const figures = figuresOf(rows, goals.rows.map((row) => ({ id: row.id, name: row.name, target: row.target, date: row.date })));
    return { savings: rows, goals: figures.goals, tiles: figures.tiles, lineDismissed: member.rows[0]?.dismissed === true };
  });
}
