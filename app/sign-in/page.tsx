import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentPerson } from '@/lib/session.ts';
import { GoogleLetter, Logo } from '../parts.tsx';

export const metadata: Metadata = { title: 'Sign in | Fledge' };

// What Fledge keeps is listed on the public design record until the privacy notice is published.
const WHAT_IS_KEPT = 'https://dhuel.github.io/fledge/01_Design/screens/1-sign-in.html';

// The sign-in screen (R1). It is open to anyone, and it asks for no password.
export default async function SignIn() {
  if (await currentPerson()) redirect('/');
  return (
    <main className="page">
      <div className="column centered">
        <Logo line="Savings and goals" />
        <div className="card wide">
          <div className="heading">
            <h1>Sign in</h1>
            <span className="pill">Invitation only</span>
          </div>
          <form action="/sign-in/google" method="post">
            <button type="submit" className="button outline full">
              <GoogleLetter />
              Sign in with Google
            </button>
          </form>
          <p className="muted">Use the Google account your invitation named. Fledge keeps no password.</p>
          <a className="link strong" href={WHAT_IS_KEPT}>
            What Fledge keeps about you
          </a>
        </div>
      </div>
    </main>
  );
}
