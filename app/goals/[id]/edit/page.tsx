import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPool } from '@/lib/db.ts';
import { goalOf, savingsToPickFor } from '@/lib/saves.ts';
import { EditGoalForm } from '../../../entry/forms.tsx';
import { Shell, signedInAfterSetup } from '../../../shell.tsx';

export const metadata: Metadata = { title: 'Edit the goal | Fledge' };

// The form "Edit the goal", for one goal (R84). The R numbers point at 02_Specification/home-set-up.md.
export default async function EditTheGoal({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { person, setup } = await signedInAfterSetup();
  // R53: a goal the household does not have opens the page-not-found screen, which tells nothing about another household.
  const goal = await goalOf(getPool(), person.id, setup.household.id, (await params).id);
  if (!goal) notFound();
  // R85: the savings that count toward this goal are ticked. R80: one that counts toward another goal cannot be.
  const savings = await savingsToPickFor(getPool(), person.id, setup.household.id, goal.id);
  return (
    <Shell person={person} setup={setup} inView="home">
      {/* R84: the trail ends with the saved name, whatever is typed in the field under it. */}
      <p className="crumb">{`Home / Goals / ${goal.name}`}</p>
      <h1 className="formTitle">Edit the goal</h1>
      <EditGoalForm goal={goal} savings={savings} />
    </Shell>
  );
}
