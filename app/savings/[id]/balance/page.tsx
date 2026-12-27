import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPool } from '@/lib/db.ts';
import { savingOf } from '@/lib/saves.ts';
import { BalanceForm } from '../../../entry/forms.tsx';
import { Shell, signedInAfterSetup } from '../../../shell.tsx';

export const metadata: Metadata = { title: 'Update the balance | Fledge' };

// The form "Update the balance", for one saving (R63). The R numbers point at 02_Specification/home-set-up.md.
export default async function UpdateTheBalance({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { person, setup } = await signedInAfterSetup();
  // R53: a saving the household does not have opens the page-not-found screen, which tells nothing about another household.
  const saving = await savingOf(getPool(), person.id, setup.household.id, (await params).id);
  if (!saving) notFound();
  return (
    <Shell person={person} setup={setup} inView="home">
      <p className="crumb">{`Home / Savings / ${saving.name}`}</p>
      <h1 className="formTitle">Update the balance</h1>
      <BalanceForm savingId={saving.id} />
    </Shell>
  );
}
