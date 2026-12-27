import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getPool } from '@/lib/db.ts';
import { firstSavingOf } from '@/lib/entries.ts';
import { Shell, signedIn } from '../../shell.tsx';
import { SavingForm } from './form.tsx';

export const metadata: Metadata = { title: 'Add your first saving | Fledge' };

// The form behind step 2 (R2, R3). It uses the same top bar and navigation as Home (R61).
// The R numbers point at 02_Specification/information-entry.md.
export default async function AddYourFirstSaving() {
  const { person, setup } = await signedIn();
  // R5: once setup has ended, this address opens Home. R4: so it does before step 1 is finished.
  if (setup.ended || setup.household.name === null) redirect('/');
  // R25: opened through "Change", the form holds the saved name, the current amount and its date.
  const saved = setup.hasSaving ? await firstSavingOf(getPool(), person.id, setup.household.id) : null;
  return (
    <Shell person={person} setup={setup} inView="home">
      <p className="crumb">Home / Set up / Step 2 of 3</p>
      <h1 className="formTitle">Add your first saving</h1>
      <SavingForm saved={saved} />
    </Shell>
  );
}
