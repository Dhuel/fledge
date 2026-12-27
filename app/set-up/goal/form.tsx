'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { SavingToPick } from '@/lib/entries.ts';
import { Field } from '../fields.tsx';
import { saveFirstGoal } from './actions.ts';

const PICK = 'goal-savings';

// The four fields of step 3 (R32), their lines of help (R33, R34) and the three buttons (R37).
// `savings` is every saving of the household. The typed fields are empty, and no box is ticked for the person (R35).
export function GoalForm({ savings }: Readonly<{ savings: SavingToPick[] }>) {
  const [state, save] = useActionState(saveFirstGoal, { typed: { name: '', target: '', date: '' }, ticked: [], problems: {} });
  return (
    // The browser's own checks are off, so every message is Fledge's own, and "Skip for now" is never held back.
    <form className="formCard" action={save} noValidate>
      <Field id="goal-name" name="name" label="Name of the goal" typed={state.typed.name} help="What you are saving toward." message={state.problems.name} />
      <Field id="goal-target" name="target" label="Target amount" kind="money" typed={state.typed.target} help="How much the goal needs in all." message={state.problems.target} />
      <Field id="goal-date" name="date" label="Target date" kind="date" typed={state.typed.date} help="When you want to reach it." message={state.problems.date} />
      <div className="f" role="group" aria-labelledby={`${PICK}-label`} aria-describedby={`${PICK}-help`}>
        <span className="l" id={`${PICK}-label`}>
          Savings that count toward this goal
        </span>
        {/* R34: each saving by name, as plain text (R58), with a box to tick. */}
        {savings.map((saving) =>
          saving.taken ? (
            // R36: a saving that already counts toward another goal cannot be ticked, and says why.
            <label className="pick off" key={saving.id}>
              <input type="checkbox" name="saving" value={saving.id} disabled aria-describedby={`${PICK}-why-${saving.id}`} />
              <span className="pickName">{saving.name}</span>
              <span className="why" id={`${PICK}-why-${saving.id}`}>
                Already counts toward another goal
              </span>
            </label>
          ) : (
            <label className="pick" key={saving.id}>
              <input type="checkbox" name="saving" value={saving.id} defaultChecked={state.ticked.includes(saving.id)} />
              <span className="pickName">{saving.name}</span>
            </label>
          ),
        )}
        <p className="h" id={`${PICK}-help`}>
          A saving counts toward one goal at most.
        </p>
      </div>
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
