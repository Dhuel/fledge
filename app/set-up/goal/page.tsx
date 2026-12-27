import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getPool } from '@/lib/db.ts';
import { savingsToPick } from '@/lib/entries.ts';
import { Shell, signedIn } from '../../shell.tsx';
import { GoalForm } from './form.tsx';

export const metadata: Metadata = { title: 'Set your first goal | Fledge' };

// The form behind step 3 (R2, R3). It uses the same top bar and navigation as Home (R61).
// The R numbers point at 02_Specification/information-entry.md.
export default async function SetYourFirstGoal() {
  const { person, setup } = await signedIn();
  // R5: once setup has ended, this address opens Home. R4: so it does before steps 1 and 2 are finished.
  if (setup.ended || setup.household.name === null || !setup.hasSaving) redirect('/');
  const savings = await savingsToPick(getPool(), person.id, setup.household.id);
  return (
    <Shell person={person} setup={setup} inView="home">
      <p className="crumb">Home / Set up / Step 3 of 3</p>
      <h1 className="formTitle">Set your first goal</h1>
      <GoalForm savings={savings} />
    </Shell>
  );
}
