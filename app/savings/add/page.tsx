import type { Metadata } from 'next';
import { getPool } from '@/lib/db.ts';
import { goalsToPick } from '@/lib/saves.ts';
import { AddSavingForm } from '../../entry/forms.tsx';
import { Shell, signedInAfterSetup } from '../../shell.tsx';

export const metadata: Metadata = { title: 'Add a saving | Fledge' };

// The form "Add a saving" (R55). It uses the same top bar and navigation as Home (R103).
// The R numbers point at 02_Specification/home-set-up.md.
export default async function AddASaving() {
  const { person, setup } = await signedInAfterSetup();
  // R57: the goals of the household, in the order Home uses.
  const goals = await goalsToPick(getPool(), person.id, setup.household.id);
  return (
    <Shell person={person} setup={setup} inView="home">
      <p className="crumb">Home / Savings / Add a saving</p>
      <h1 className="formTitle">Add a saving</h1>
      <AddSavingForm goals={goals} />
    </Shell>
  );
}
