'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { appOrigin } from '@/lib/auth.ts';
import { getPool } from '@/lib/db.ts';
import { setFirstGoal, skipFirstGoal } from '@/lib/entries.ts';
import { setupOf } from '@/lib/households.ts';
import { requirePerson } from '@/lib/session.ts';
import type { GoalFormState } from './state.ts';

const text = (form: FormData, name: string): string => {
  const field = form.get(name);
  return typeof field === 'string' ? field : '';
};

// Saving or skipping the step 3 form. It runs on the server, so both work with page scripts switched off (R53).
// The household is the signed-in person's own. Nothing the form sends can name another one (access rules).
export async function saveFirstGoal(_shown: GoalFormState, form: FormData): Promise<GoalFormState> {
  // R53: a request from another site is refused. The proxy refuses it first, and this is the second check.
  if ((await headers()).get('origin') !== appOrigin()) throw new Error('A request from another site was refused.');
  const person = await requirePerson();
  const setup = await setupOf(getPool(), person.id);
  // R5: once setup has ended, this form saves nothing. R4: nor does it before step 2 is finished.
  if (!setup || setup.ended || setup.household.name === null || !setup.hasSaving) redirect('/');
  // R39: "Skip for now" saves no goal and ends setup. What was typed is not checked and not kept.
  if (text(form, 'press') === 'skip') {
    await skipFirstGoal(getPool(), person.id, setup.household.id);
    revalidatePath('/', 'layout');
    redirect('/');
  }
  const typed = { name: text(form, 'name'), target: text(form, 'target'), date: text(form, 'date') };
  const ticked = form.getAll('saving').filter((value): value is string => typeof value === 'string');
  // R52: each value is checked here on the server, and again by the database.
  const result = await setFirstGoal(getPool(), person.id, setup.household.id, typed, ticked);
  if (!result.saved) {
    // R36: a ticked saving came to count toward another goal. Nothing was saved, and the list is read again.
    if ('taken' in result) {
      revalidatePath('/set-up/goal');
      return { typed, ticked: [], problems: {} };
    }
    // R50: a refused save keeps the person on the form, with what they typed and every message.
    return { typed, ticked, problems: result.problems };
  }
  // Home and the navigation change when setup ends, so no page is shown again from memory after a save.
  revalidatePath('/', 'layout');
  // R38: "Save and finish" opens Home.
  redirect('/');
}
