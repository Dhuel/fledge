import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from './auth.ts';

export type Person = { id: string; name: string };

// The signed-in person, read from the database on every call, or null.
// The proxy has already renewed the session for this visit, so this check only reads.
export async function currentPerson(): Promise<Person | null> {
  // Reading the request first tells Next.js that this page is made for each visit, never when the app is built.
  const sent = await headers();
  const found = await getAuth().api.getSession({ headers: sent, query: { disableRefresh: true } });
  return found ? { id: found.user.id, name: found.user.name } : null;
}

// R13: a page that needs a session sends a visitor without one to the sign-in screen.
export async function requirePerson(): Promise<Person> {
  const person = await currentPerson();
  if (!person) redirect('/sign-in');
  return person;
}
