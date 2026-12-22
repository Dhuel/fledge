import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getPool } from '@/lib/db.ts';
import { householdOf } from '@/lib/households.ts';
import { requirePerson } from '@/lib/session.ts';
import { Check, Logo, SignOut } from '../parts.tsx';

export const metadata: Metadata = { title: 'Welcome | Fledge' };

// The welcome screen a person sees on their first sign-in (R9, R10).
// The name is the one Google gave, and the household name is the one its first person chose (R24).
export default async function Welcome() {
  const person = await requirePerson();
  const household = await householdOf(getPool(), person.id);
  if (!household) redirect('/');
  const starting = household.name === null;
  const points = starting
    ? ['Name your household', 'Add your first saving and set your first goal', 'Anyone invited to it later sees the name you chose']
    : ['See its savings and goals', 'Add and change savings and goals', 'Every change is recorded with your name and the date'];
  return (
    <main className="page">
      <div className="column">
        <Logo />
        <div className="card">
          <div className="intro">
            {starting ? <h1>Welcome to Fledge</h1> : <h1>Welcome to {household.name}</h1>}
            {starting ? <p>Signed in as {person.name}. You are starting a new household.</p> : <p>Signed in as {person.name}</p>}
          </div>
          <div className="note">
            <p className="noteTitle">{starting ? 'What happens next' : 'In this household you can'}</p>
            <ul>
              {points.map((point) => (
                <li key={point}>
                  <Check />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          {/* Naming the household waits for its own specification, so both buttons lead to Home for now. */}
          <Link className="button primary full" href="/">
            {starting ? 'Name your household' : 'Continue'}
          </Link>
          <SignOut label="Not you? Sign out" />
        </div>
      </div>
    </main>
  );
}
