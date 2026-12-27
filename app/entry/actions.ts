'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { appOrigin } from '@/lib/auth.ts';
import { getPool } from '@/lib/db.ts';
import { setupOf } from '@/lib/households.ts';
import { addBalance, addGoal, addSaving, changeGoal, changeSaving, savingsToPickFor } from '@/lib/saves.ts';
import type { GoalSaveResult } from '@/lib/saves.ts';
import { requirePerson } from '@/lib/session.ts';
import type { AddSavingState, BalanceState, EditSavingState, GoalState } from './state.ts';

// The saves of the five forms used after setup. The R numbers point at 02_Specification/home-set-up.md.
// Each runs on the server, so each form saves with page scripts switched off (R91).
// The household is the signed-in person's own. Nothing a form sends can name another one (access rules).

const text = (form: FormData, name: string): string => {
  const field = form.get(name);
  return typeof field === 'string' ? field : '';
};

// Who is saving, and for which household. Every save starts here.
async function member(): Promise<{ personId: string; householdId: string }> {
  // R91: a request from another site is refused. The proxy refuses it first, and this is the second check.
  if ((await headers()).get('origin') !== appOrigin()) throw new Error('A request from another site was refused.');
  const person = await requirePerson();
  const setup = await setupOf(getPool(), person.id);
  // R52: before setup has ended, these forms save nothing, and Home shows the current step.
  if (!setup || !setup.ended) redirect('/');
  return { personId: person.id, householdId: setup.household.id };
}

// R46: each form returns to Home when it is saved. Home changes with every save, so it is never shown again from memory.
function backToHome(): never {
  revalidatePath('/', 'layout');
  redirect('/');
}

// "Save saving" on "Add a saving" (R61): the saving, its first balance and its goal, in one step.
export async function saveNewSaving(_shown: AddSavingState, form: FormData): Promise<AddSavingState> {
  const { personId, householdId } = await member();
  const typed = { name: text(form, 'name'), amount: text(form, 'amount'), date: text(form, 'date') };
  const goal = text(form, 'goal');
  // R90: each value is checked here on the server, and again by the database.
  const result = await addSaving(getPool(), personId, householdId, typed, goal);
  if (result.saved) backToHome();
  // A goal that is not the household's own saves nothing. The form shows again with "No goal yet" picked.
  if ('missing' in result) return { typed, goal: '', problems: {} };
  // R89: a refused save keeps the person on the form, with what they typed and every message.
  return { typed, goal, problems: result.problems };
}

// "Save balance" on "Update the balance" (R67): one more balance for the saving. No earlier balance is altered or removed.
// `item` names the saving. A saving the household does not have finds no page (R53).
export async function saveBalance(_shown: BalanceState, form: FormData): Promise<BalanceState> {
  const { personId, householdId } = await member();
  const typed = { amount: text(form, 'amount'), date: text(form, 'date') };
  const result = await addBalance(getPool(), personId, householdId, text(form, 'item'), typed);
  // R68: a save with the amount and the date of the current amount adds no balance, and Home opens all the same.
  if (result.saved) backToHome();
  if ('missing' in result) notFound();
  return { typed, problems: result.problems };
}

// "Save changes" on "Edit the saving" (R75, R76): the name, and the goal the saving counts toward.
// Picking another goal moves the saving in one step. Picking "No goal yet" takes it off its goal.
export async function saveSavingChanges(_shown: EditSavingState, form: FormData): Promise<EditSavingState> {
  const { personId, householdId } = await member();
  const name = text(form, 'name');
  const goal = text(form, 'goal');
  const result = await changeSaving(getPool(), personId, householdId, text(form, 'item'), name, goal);
  if (result.saved) backToHome();
  // A saving or a goal the household does not have saves nothing, and finds no page (R53).
  if ('missing' in result) notFound();
  return { name, goal, problems: result.problems };
}

const typedGoal = (form: FormData) => ({
  typed: { name: text(form, 'name'), target: text(form, 'target'), date: text(form, 'date') },
  ticked: form.getAll('saving').filter((value): value is string => typeof value === 'string'),
});

// What a goal form shows after a save that was refused. `goalId` is the goal being edited, or null for a new one.
async function refusedGoal(result: Exclude<GoalSaveResult, { saved: true }>, who: { personId: string; householdId: string }, goalId: string | null, sent: ReturnType<typeof typedGoal>): Promise<GoalState> {
  if ('missing' in result) notFound();
  if ('taken' in result) {
    // R88: a ticked saving came to count toward another goal. Nothing was saved.
    // The list is read again, so the form shows that saving marked as R80 says, and it is no longer ticked.
    const savings = await savingsToPickFor(getPool(), who.personId, who.householdId, goalId);
    const free = new Set(savings.filter((saving) => !saving.taken).map((saving) => saving.id));
    return { typed: sent.typed, ticked: sent.ticked.filter((id) => free.has(id)), problems: {}, savings };
  }
  // R89: a refused save keeps the person on the form, with what they typed, the boxes they ticked and every message.
  return { typed: sent.typed, ticked: sent.ticked, problems: result.problems, savings: null };
}

// "Save goal" on "Add a goal" (R83): the goal and its ticked savings, in one step. A goal may have no saving ticked.
export async function saveNewGoal(_shown: GoalState, form: FormData): Promise<GoalState> {
  const who = await member();
  const sent = typedGoal(form);
  const result = await addGoal(getPool(), who.personId, who.householdId, sent.typed, sent.ticked);
  if (result.saved) backToHome();
  return refusedGoal(result, who, null, sent);
}

// "Save changes" on "Edit the goal" (R86): the name, the target and the date.
// Each ticked saving counts toward the goal, and each one not ticked no longer does. `item` names the goal.
export async function saveGoalChanges(_shown: GoalState, form: FormData): Promise<GoalState> {
  const who = await member();
  const sent = typedGoal(form);
  const goalId = text(form, 'item');
  // R87: the checks are those of "Add a goal". A saved target date that has passed is accepted while it is unchanged.
  const result = await changeGoal(getPool(), who.personId, who.householdId, goalId, sent.typed, sent.ticked);
  if (result.saved) backToHome();
  return refusedGoal(result, who, goalId, sent);
}
