'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { appOrigin } from '@/lib/auth.ts';
import { getPool } from '@/lib/db.ts';
import { addFirstSaving, changeFirstSaving } from '@/lib/entries.ts';
import { setupOf } from '@/lib/households.ts';
import { requirePerson } from '@/lib/session.ts';
import type { SavingFormState } from './state.ts';

const text = (form: FormData, name: string): string => {
  const field = form.get(name);
  return typeof field === 'string' ? field : '';
};

// Saving the step 2 form. It runs on the server, so the form saves with page scripts switched off (R53).
// The household is the signed-in person's own. Nothing the form sends can name another one (access rules).
export async function saveFirstSaving(_shown: SavingFormState, form: FormData): Promise<SavingFormState> {
  // R53: a request from another site is refused. The proxy refuses it first, and this is the second check.
  if ((await headers()).get('origin') !== appOrigin()) throw new Error('A request from another site was refused.');
  const person = await requirePerson();
  const setup = await setupOf(getPool(), person.id);
  // R5: once setup has ended, this form saves nothing. R4: nor does it before step 1 is finished.
  if (!setup || setup.ended || setup.household.name === null) redirect('/');
  const typed = { name: text(form, 'name'), amount: text(form, 'amount'), date: text(form, 'date') };
  const asNew = text(form, 'opened') !== 'change';
  // R24: this form never makes a second saving. A save as new, for a household that has one, adds nothing and opens Home.
  if (asNew && setup.hasSaving) redirect('/');
  if (!asNew && !setup.hasSaving) redirect('/');
  // R52: each value is checked here on the server, and again by the database.
  const result = asNew
    ? await addFirstSaving(getPool(), person.id, setup.household.id, typed)
    : await changeFirstSaving(getPool(), person.id, setup.household.id, typed);
  // R50: a refused save keeps the person on the form, with what they typed and every message.
  if (!result.saved) return { typed, problems: result.problems };
  // Home and the navigation change with a first saving, so no page is shown again from memory after a save.
  revalidatePath('/', 'layout');
  // R14: a first saving opens step 3. R24: a save as new that added nothing opens Home. R27: a change returns to Home.
  redirect(asNew && result.added ? '/set-up/goal' : '/');
}
