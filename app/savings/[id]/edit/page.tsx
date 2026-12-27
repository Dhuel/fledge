import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPool } from '@/lib/db.ts';
import { goalsToPick, savingOf } from '@/lib/saves.ts';
import { EditSavingForm } from '../../../entry/forms.tsx';
import { Shell, signedInAfterSetup } from '../../../shell.tsx';

export const metadata: Metadata = { title: 'Edit the saving | Fledge' };

// The form "Edit the saving", for one saving (R70). The R numbers point at 02_Specification/home-set-up.md.
export default async function EditTheSaving({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { person, setup } = await signedInAfterSetup();
  // R53: a saving the household does not have opens the page-not-found screen, which tells nothing about another household.
  const saving = await savingOf(getPool(), person.id, setup.household.id, (await params).id);
  if (!saving) notFound();
  const goals = await goalsToPick(getPool(), person.id, setup.household.id);
  return (
    <Shell person={person} setup={setup} inView="home">
      {/* R70: the trail ends with the saved name, whatever is typed in the field under it. */}
      <p className="crumb">{`Home / Savings / ${saving.name}`}</p>
      <h1 className="formTitle">Edit the saving</h1>
      <EditSavingForm saving={saving} goals={goals} />
    </Shell>
  );
}
