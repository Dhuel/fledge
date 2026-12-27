import type { Metadata } from 'next';
import Link from 'next/link';
import { getPool } from '@/lib/db.ts';
import { homeOf } from '@/lib/home.ts';
import { HomeSetUp } from './home-set-up.tsx';
import { SetupHelp } from './setup-help.tsx';
import { Shell, signedIn } from './shell.tsx';

export const metadata: Metadata = { title: 'Home | Fledge' };

// R8 and R9: the three steps, the button each one has until it is finished, and the form that button opens.
// The forms behind steps 2 and 3 are specified in 02_Specification/information-entry.md (R2, R3 there).
const STEPS = [
  { title: 'Name your household', button: 'Name your household', form: '/set-up/household' },
  { title: 'Add your first saving', button: 'Add a saving', form: '/set-up/saving' },
  { title: 'Set your first goal', button: 'Set a goal', form: '/set-up/goal' },
];

function Tick() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 12L10 17L19 7" />
    </svg>
  );
}

// Home on a first visit (R2): the title, the Set up heading with its "?", and three steps (R7).
// Nothing is typed here (R13), and nothing is shown that the household did not enter (R46).
// When setup has ended, Home once set up takes this screen's place (R6). That screen has its own specification.
export default async function Home() {
  const { person, setup } = await signedIn();
  // R2 and R3 of 02_Specification/home-set-up.md: once setup has ended, Home shows Home once set up, to every member.
  // It shows no setup steps, and no page stands in for it (R47 and R48 of 02_Specification/information-entry.md).
  if (setup.ended) {
    const home = await homeOf(getPool(), person.id, setup.household.id);
    return (
      <Shell person={person} setup={setup} inView="home">
        <HomeSetUp household={setup.household.name} home={home} />
      </Shell>
    );
  }
  // R3: a step is finished when what it asks for exists. Setup has not ended, so step 3 is not finished.
  const finished = [setup.household.name !== null, setup.hasSaving, false];
  // R4: the current step is the first one that is not finished.
  const current = finished.indexOf(false);
  return (
    <Shell person={person} setup={setup} inView="home">
      <div className="head">
        <h1>Home</h1>
      </div>
      <section className="setup" aria-labelledby="set-up">
        <div className="sethead">
          <h2 id="set-up">Set up</h2>
          <SetupHelp />
        </div>
        <ol className="steps">
          {STEPS.map((step, index) => (
            // R10: the current step has the thicker outline and the only filled button, and is read as the current step.
            <li key={step.form} className={index === current ? 'item current' : 'item'} aria-current={index === current ? 'step' : undefined}>
              <p className="stepName">{`${index + 1}. ${step.title}`}</p>
              {finished[index] ? (
                // R11: a finished step shows Done with a tick, and Change in place of its first button.
                <>
                  <span className="good">
                    <Tick />
                    Done
                  </span>
                  <Link className="btn" href={step.form} aria-label={`Change: ${step.title}`}>
                    Change
                  </Link>
                </>
              ) : (
                <Link className={index === current ? 'btn pri' : 'btn'} href={step.form}>
                  {step.button}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </section>
      {/* R15: the space under the steps stays empty. */}
    </Shell>
  );
}
