import type { Metadata } from 'next';
import { getPool } from '@/lib/db.ts';
import { householdOf } from '@/lib/households.ts';
import { requirePerson } from '@/lib/session.ts';
import { Logo, SignOut } from './parts.tsx';

export const metadata: Metadata = { title: 'Home | Fledge' };

// Home, as far as the sign-in specification covers it: a page that needs a session (R13),
// shows who is signed in and their household's name once it has one (R24), and lets them sign out (R15).
// What Home shows on a first visit waits for its own specification, so nothing else is here.
export default async function Home() {
  const person = await requirePerson();
  const household = await householdOf(getPool(), person.id);
  return (
    <main className="page">
      <div className="column">
        <Logo />
        <div className="card">
          <div className="intro">
            {household?.name ? <p className="label">{household.name}</p> : null}
            <h1>Home</h1>
            <p>Signed in as {person.name}</p>
          </div>
          <SignOut label="Sign out" />
        </div>
      </div>
    </main>
  );
}
