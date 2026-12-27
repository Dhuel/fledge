'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { SavingToPick } from '@/lib/entries.ts';
import { GoalFields, SavingsToTick } from '../fields.tsx';
import { saveFirstGoal } from './actions.ts';

// The four fields of step 3 (R32), their lines of help (R33, R34) and the three buttons (R37).
// `savings` is every saving of the household. The typed fields are empty, and no box is ticked for the person (R35).
export function GoalForm({ savings }: Readonly<{ savings: SavingToPick[] }>) {
  const [state, save] = useActionState(saveFirstGoal, { typed: { name: '', target: '', date: '' }, ticked: [], problems: {} });
  return (
    // The browser's own checks are off, so every message is Fledge's own, and "Skip for now" is never held back.
    <form className="formCard" action={save} noValidate>
      <GoalFields typed={state.typed} problems={state.problems} />
      {/* R34 and R36: each saving with a box to tick. One that counts toward another goal cannot be ticked, and says why. */}
      <SavingsToTick savings={savings} ticked={state.ticked} />
      <div className="acts">
        {/* R37: three buttons in this order, and only the first is filled. The pressed one is sent by name. */}
        <button className="btn pri" type="submit" name="press" value="save">
          Save and finish
        </button>
        <button className="btn" type="submit" name="press" value="skip">
          Skip for now
        </button>
        {/* R40: a link, so what was typed is never sent. */}
        <Link className="btn" href="/">
          Cancel
        </Link>
      </div>
    </form>
  );
}
