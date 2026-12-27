import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getPool } from '@/lib/db.ts';
import { setupOf } from '@/lib/households.ts';
import type { Setup } from '@/lib/households.ts';
import { requirePerson } from '@/lib/session.ts';
import type { Person } from '@/lib/session.ts';
import { Logo, SignOut } from './parts.tsx';

// The frame every signed-in page shares: the navigation, the top bar, and the menu a phone shows in their place.
// It follows the drawings on 01_Design/screens/2-home-first-visit.html.
// The R numbers point at 02_Specification/home-first-visit.md.

export type PageInView = 'home' | 'savings' | 'goals' | 'settings';

const PAGE_NAMES: Record<PageInView, string> = { home: 'Home', savings: 'Savings', goals: 'Goals', settings: 'Settings' };

// R1: the signed-in person and what their household's setup has reached.
// A visitor without a session is sent to the sign-in screen. A person in no household finds no page (access rules).
export async function signedIn(): Promise<{ person: Person; setup: Setup }> {
  const person = await requirePerson();
  const setup = await setupOf(getPool(), person.id);
  if (!setup) notFound();
  return { person, setup };
}

// For the five forms used after setup (02_Specification/home-set-up.md, R51 and R52).
// Before setup has ended, the address of each form sends the person to Home, where the current step is marked.
export async function signedInAfterSetup(): Promise<{ person: Person; setup: Setup }> {
  const found = await signedIn();
  if (!found.setup.ended) redirect('/');
  return found;
}

const icon = { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false } as const;

const ICONS: Record<PageInView, ReactNode> = {
  home: (
    <svg {...icon}>
      <path d="M4 11L12 4L20 11V20H14V14H10V20H4Z" />
    </svg>
  ),
  savings: (
    <svg {...icon}>
      <path d="M4 8H20V19H4Z M4 8L7 5H17L20 8 M15 13.5H17" />
    </svg>
  ),
  goals: (
    <svg {...icon}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  settings: (
    <svg {...icon}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3V6 M12 18V21 M3 12H6 M18 12H21 M5.6 5.6L7.8 7.8 M16.2 16.2L18.4 18.4 M5.6 18.4L7.8 16.2 M16.2 7.8L18.4 5.6" />
    </svg>
  ),
};

// One line of the navigation. A page whose setup step is not finished carries "Set up" and is not a link (R21, R22).
function Item({ page, href, inView, waiting }: Readonly<{ page: PageInView; href: string; inView: PageInView; waiting?: boolean }>) {
  if (waiting) {
    return (
      <span className="nav">
        {ICONS[page]}
        {PAGE_NAMES[page]}
        <span className="pill">Set up</span>
      </span>
    );
  }
  const on = page === inView;
  return (
    <Link className={on ? 'nav on' : 'nav'} href={href} aria-current={on ? 'page' : undefined}>
      {ICONS[page]}
      {PAGE_NAMES[page]}
    </Link>
  );
}

// R20: Home, Savings, Goals and Settings, grouped as drawn.
function Navigation({ label, inView, savingsOn, goalsOn }: Readonly<{ label: string; inView: PageInView; savingsOn: boolean; goalsOn: boolean }>) {
  return (
    <nav aria-label={label}>
      <div className="grp">
        <p className="gh">Start</p>
        <Item page="home" href="/" inView={inView} />
      </div>
      <div className="grp">
        <p className="gh">Money</p>
        <Item page="savings" href="/savings" inView={inView} waiting={!savingsOn} />
        <Item page="goals" href="/goals" inView={inView} waiting={!goalsOn} />
      </div>
      <div className="grp">
        <p className="gh">Support</p>
        <Item page="settings" href="/settings" inView={inView} />
      </div>
    </nav>
  );
}

// R14: the household name once it has one, then the name Google gave. Both are shown as plain text (R41).
function Names({ person, household }: Readonly<{ person: string; household: string | null }>) {
  return (
    <>
      {household === null ? null : <span className="household">{household}</span>}
      <span className="person">{person}</span>
    </>
  );
}

export function Shell({ person, setup, inView, children }: Readonly<{ person: Person; setup: Setup; inView: PageInView; children: ReactNode }>) {
  // R21: Savings is switched on by step 2. R22: Goals is switched on by step 3.
  // Step 3 is finished when setup has ended, whether the goal was saved or skipped (R49 of information-entry.md).
  const pages = { inView, savingsOn: setup.hasSaving, goalsOn: setup.ended };
  const names = <Names person={person.name} household={setup.household.name} />;
  return (
    <div className="shell">
      {/* R23: on a phone the navigation is folded behind a menu button. It opens without page scripts. */}
      <header className="top">
        <span className="tile">
          <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true" focusable="false">
            <g fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
              <path d="M8 30 A24 24 0 0 0 56 30" />
              <ellipse cx="32" cy="20" rx="10" ry="13" fill="#ffffff" stroke="none" />
            </g>
          </svg>
        </span>
        <details className="menu">
          <summary aria-label={`Menu. Page in view: ${PAGE_NAMES[inView]}`}>
            <svg {...icon} strokeLinejoin={undefined}>
              <path d="M4 7H20 M4 12H20 M4 17H20" />
            </svg>
            {PAGE_NAMES[inView]}
            <svg {...icon} className="chev">
              <path d="M6 9L12 15L18 9" />
            </svg>
          </summary>
          <div className="panel">
            <Navigation label="Menu" {...pages} />
            <div className="who">
              <span className="whoNames">{names}</span>
              <SignOut label="Sign out" className="btn" />
            </div>
          </div>
        </details>
      </header>
      <aside className="side">
        <Logo line="Savings and goals" />
        <Navigation label="Main" {...pages} />
      </aside>
      <div className="main">
        <div className="bar">
          {names}
          <SignOut label="Sign out" className="btn" />
        </div>
        <main className="body">{children}</main>
      </div>
    </div>
  );
}

// R48: the short page a link opens until its own page is built. It says so and leads back to Home.
export async function NotBuilt({ title, inView }: Readonly<{ title: string; inView: PageInView }>) {
  const { person, setup } = await signedIn();
  return (
    <Shell person={person} setup={setup} inView={inView}>
      <h1 className="formTitle">{title}</h1>
      <p className="lead">This page is not built yet.</p>
      <Link className="btn back" href="/">
        Back to Home
      </Link>
    </Shell>
  );
}
