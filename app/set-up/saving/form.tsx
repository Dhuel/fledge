'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { FirstSaving } from '@/lib/entries.ts';
import { Field } from '../fields.tsx';
import { saveFirstSaving } from './actions.ts';

// The three fields of step 2 (R7), their lines of help (R8 to R10) and the two buttons.
// `saved` is the saving the household has, or null before it has one. All three fields are then empty (R13).
export function SavingForm({ saved }: Readonly<{ saved: FirstSaving | null }>) {
  const [state, save] = useActionState(saveFirstSaving, { typed: saved ?? { name: '', amount: '', date: '' }, problems: {} });
  return (
    // The browser's own checks are off, so every message is Fledge's own and reads the same with or without scripts.
    <form className="formCard" action={save} noValidate>
      {/* R24: says whether the form was opened to add the saving or through "Change". It holds nothing a person typed. */}
      <input type="hidden" name="opened" value={saved === null ? 'new' : 'change'} />
      <Field id="saving-name" name="name" label="Name of the saving" typed={state.typed.name} help="What you call it, such as the account or the pot it sits in." message={state.problems.name} />
      <Field id="saving-amount" name="amount" label="Amount" kind="money" typed={state.typed.amount} help="The balance as it stands. Type the figure from your own statement." message={state.problems.amount} />
      <Field id="saving-date" name="date" label="Date the amount was true" kind="date" typed={state.typed.date} help="Today, unless you are reading it from an older statement." message={state.problems.date} />
      <div className="acts">
        {/* R14 and R27: "Save and continue" for a first saving, "Save" when the form was opened through "Change". */}
        <button className="btn pri" type="submit">
          {saved === null ? 'Save and continue' : 'Save'}
        </button>
        {/* R15: a link, so what was typed is never sent. */}
        <Link className="btn" href="/">
          Cancel
        </Link>
      </div>
    </form>
  );
}
