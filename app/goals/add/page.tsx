import type { Metadata } from 'next';
import { getPool } from '@/lib/db.ts';
import { savingsToPickFor } from '@/lib/saves.ts';
import { AddGoalForm } from '../../entry/forms.tsx';
import { Shell, signedInAfterSetup } from '../../shell.tsx';

export const metadata: Metadata = { title: 'Add a goal | Fledge' };

// The form "Add a goal" (R77). The R numbers point at 02_Specification/home-set-up.md.
export default async function AddAGoal() {
  const { person, setup } = await signedInAfterSetup();
  // R79: each saving of the household, in the order Home uses. R80: one that has a goal cannot be ticked.
  const savings = await savingsToPickFor(getPool(), person.id, setup.household.id, null);
  return (
    <Shell person={person} setup={setup} inView="home">
      <p className="crumb">Home / Goals / Add a goal</p>
      <h1 className="formTitle">Add a goal</h1>
      <AddGoalForm savings={savings} />
    </Shell>
  );
}
