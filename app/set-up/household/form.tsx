'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { saveHouseholdName } from './actions.ts';

const FIELD = 'household-name';

function Warning() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V13 M12 16.5V16.6" />
    </svg>
  );
}

// The one field of step 1 (R27), its line of help (R28) and its two buttons.
// `saved` is the name the household has, or null on a first naming (R29).
export function HouseholdForm({ saved }: Readonly<{ saved: string | null }>) {
  const [state, save] = useActionState(saveHouseholdName, { typed: saved ?? '', message: null });
  const refused = state.message !== null;
  return (
    // The browser's own checks are off, so every message is Fledge's own and reads the same with or without scripts.
    <form className="formCard" action={save} noValidate>
      <div className="f">
        <label className="l" htmlFor={FIELD}>
          Household name
        </label>
        {/* R36: a refused field has a thicker edge, and its message has words and an icon. Color is not the only signal. */}
        <input
          className={refused ? 'in err' : 'in'}
          id={FIELD}
          name="name"
          type="text"
          defaultValue={state.typed}
          autoComplete="off"
          aria-invalid={refused ? true : undefined}
          aria-describedby={refused ? `${FIELD}-message` : `${FIELD}-help`}
        />
        {refused ? (
          <p className="e" id={`${FIELD}-message`}>
            <Warning />
            {state.message}
          </p>
        ) : (
          <p className="h" id={`${FIELD}-help`}>
            The name everyone in the household will see. It can be changed later in Settings.
          </p>
        )}
      </div>
      <div className="acts">
        {/* R30 and R47: "Save and continue" on a first naming, "Save" when the form was opened through "Change". */}
        <button className="btn pri" type="submit">
          {saved === null ? 'Save and continue' : 'Save'}
        </button>
        {/* R31: a link, so what was typed is never sent. */}
        <Link className="btn" href="/">
          Cancel
        </Link>
      </div>
    </form>
  );
}
