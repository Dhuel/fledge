import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { signingSecret } from '@/lib/auth.ts';
import { REFUSAL_COOKIE, openRefusal } from '@/lib/sign-in/refusal.ts';
import { GoogleLetter, Lock, Logo, SignOut } from '../parts.tsx';

export const metadata: Metadata = { title: 'Not on the invitation list | Fledge' };

// The refused screen (R8), and the same screen with two changed lines for an address Google has not confirmed (R27).
// The heading is the same in both, so the screen does not reveal whether an address is on the list.
// The address shown is the one Google gave, carried here by sign-in itself. Without it there is nothing to show.
export default async function NotInvited() {
  const refusal = openRefusal((await cookies()).get(REFUSAL_COOKIE)?.value, signingSecret());
  if (!refusal) redirect('/sign-in');
  const unconfirmed = refusal.reason === 'not_verified';
  return (
    <main className="page">
      <div className="column">
        <Logo />
        <div className="card">
          <Lock />
          <div className="intro">
            <h1>This Google account is not on the invitation list</h1>
            <p>{unconfirmed ? 'Google has not confirmed this email address.' : 'Fledge is open by invitation for now.'}</p>
          </div>
          <div className="note tight">
            <span>
              Signed in as <span className="value">{refusal.email}</span>
            </span>
            <span>{unconfirmed ? 'Confirm it with Google, then try again.' : 'If you were invited, use the Google account the invitation named.'}</span>
          </div>
          <form action="/sign-in/google" method="post">
            <input type="hidden" name="account" value="choose" />
            <button type="submit" className="button outline">
              <GoogleLetter />
              Use another account
            </button>
          </form>
          <SignOut label="Sign out" />
        </div>
      </div>
    </main>
  );
}
