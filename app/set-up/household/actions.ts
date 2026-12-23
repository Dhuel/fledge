'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { appOrigin } from '@/lib/auth.ts';
import { getPool } from '@/lib/db.ts';
import { NAME_MESSAGES, householdOf, nameHousehold } from '@/lib/households.ts';
import { requirePerson } from '@/lib/session.ts';
import type { FormState } from './state.ts';

// Saving the step 1 form. It runs on the server, so the form saves with page scripts switched off (R38).
// The household is the signed-in person's own. Nothing the form sends can name another one (access rules).
export async function saveHouseholdName(_shown: FormState, form: FormData): Promise<FormState> {
  // R38: a request from another site is refused. The proxy refuses it first, and this is the second check.
  if ((await headers()).get('origin') !== appOrigin()) throw new Error('A request from another site was refused.');
  const person = await requirePerson();
  const household = await householdOf(getPool(), person.id);
  if (!household) redirect('/');
  const field = form.get('name');
  const typed = typeof field === 'string' ? field : '';
  // R37: the name is checked here on the server, and again by the database.
  const result = await nameHousehold(getPool(), person.id, household.id, typed);
  // R33 to R35: a refused name is not saved. The person stays on the form with what they typed.
  if (!result.saved) return { typed, message: NAME_MESSAGES[result.problem] };
  // Every page shows the name in its top bar, so none is shown again from memory after a save.
  revalidatePath('/', 'layout');
  // R30: a first naming opens step 2. R47: a changed name returns to Home.
  redirect(result.first ? '/set-up/saving' : '/');
}
