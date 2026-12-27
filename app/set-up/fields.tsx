import Link from 'next/link';
import type { GoalProblems, GoalTyped } from '@/lib/entries.ts';

// The pieces the setup forms behind steps 2 and 3 share with the five forms used after setup.
// Each follows the drawings on 01_Design/screens/3-information-entry.html.
// The R numbers point at 02_Specification/information-entry.md, unless a line names home-set-up.md.

export function Warning() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V13 M12 16.5V16.6" />
    </svg>
  );
}

type FieldProps = Readonly<{
  id: string;
  name: string;
  label: string;
  // "money" puts the fixed "$" in front (R11). "date" is the browser's own date picker, with its calendar icon (R12).
  kind?: 'text' | 'money' | 'date';
  typed: string;
  help: string;
  message?: string;
}>;

// One field: its label, which stays visible above it (R7), and under it a line of help or a message.
// R51: a message has words and an icon, the field gets a thicker edge, and the message takes the help line's place.
export function Field({ id, name, label, kind = 'text', typed, help, message }: FieldProps) {
  const refused = message !== undefined;
  const input = (
    <input
      className={refused ? 'in err' : 'in'}
      id={id}
      name={name}
      type={kind === 'date' ? 'date' : 'text'}
      inputMode={kind === 'money' ? 'decimal' : undefined}
      defaultValue={typed}
      autoComplete="off"
      aria-invalid={refused ? true : undefined}
      aria-describedby={refused ? `${id}-message` : `${id}-help`}
    />
  );
  return (
    <div className="f">
      <label className="l" htmlFor={id}>
        {label}
      </label>
      {kind === 'money' ? (
        // R11: the sign is fixed. It is not typed, and it is not sent or stored with the amount.
        <div className="money">
          <span className="pre">$</span>
          {input}
        </div>
      ) : (
        input
      )}
      {refused ? (
        <p className="e" id={`${id}-message`}>
          <Warning />
          {message}
        </p>
      ) : (
        <p className="h" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}

type TypedProps = Readonly<{ typed: string; message?: string; help?: string }>;

// The three fields of step 2 (R7), with their lines of help (R8 to R10). "Add a saving" uses all three.
// "Update the balance" and "Edit the saving" use them with their own help (home-set-up.md, R65 and R72).
export function SavingNameField({ typed, message, help = 'What you call it, such as the account or the pot it sits in.' }: TypedProps) {
  return <Field id="saving-name" name="name" label="Name of the saving" typed={typed} help={help} message={message} />;
}

export function AmountField({ typed, message, help = 'The balance as it stands. Type the figure from your own statement.' }: TypedProps) {
  return <Field id="saving-amount" name="amount" label="Amount" kind="money" typed={typed} help={help} message={message} />;
}

export function TrueDateField({ typed, message, help = 'Today, unless you are reading it from an older statement.' }: TypedProps) {
  return <Field id="saving-date" name="date" label="Date the amount was true" kind="date" typed={typed} help={help} message={message} />;
}

// The three typed fields of step 3 (R32), with their lines of help (R33). Both goal forms after setup use them.
export function GoalFields({ typed, problems }: Readonly<{ typed: GoalTyped; problems: GoalProblems }>) {
  return (
    <>
      <Field id="goal-name" name="name" label="Name of the goal" typed={typed.name} help="What you are saving toward." message={problems.name} />
      <Field id="goal-target" name="target" label="Target amount" kind="money" typed={typed.target} help="How much the goal needs in all." message={problems.target} />
      <Field id="goal-date" name="date" label="Target date" kind="date" typed={typed.date} help="When you want to reach it." message={problems.date} />
    </>
  );
}

const PICK = 'goal-savings';

// The last field of step 3 (R34): each saving by name, as plain text (R58), with a box to tick.
// `taken` marks a saving that counts toward another goal. It cannot be ticked, and says why (R36, and home-set-up.md R80).
export function SavingsToTick({ savings, ticked }: Readonly<{ savings: ReadonlyArray<{ id: string; name: string; taken: boolean }>; ticked: readonly string[] }>) {
  return (
    <div className="f" role="group" aria-labelledby={`${PICK}-label`} aria-describedby={`${PICK}-help`}>
      <span className="l" id={`${PICK}-label`}>
        Savings that count toward this goal
      </span>
      {savings.map((saving) =>
        saving.taken ? (
          <label className="pick off" key={saving.id}>
            <input type="checkbox" name="saving" value={saving.id} disabled aria-describedby={`${PICK}-why-${saving.id}`} />
            <span className="pickName">{saving.name}</span>
            <span className="why" id={`${PICK}-why-${saving.id}`}>
              Already counts toward another goal
            </span>
          </label>
        ) : (
          <label className="pick" key={saving.id}>
            <input type="checkbox" name="saving" value={saving.id} defaultChecked={ticked.includes(saving.id)} />
            <span className="pickName">{saving.name}</span>
          </label>
        ),
      )}
      <p className="h" id={`${PICK}-help`}>
        A saving counts toward one goal at most.
      </p>
    </div>
  );
}

// "Counts toward" on the two saving forms used after setup (home-set-up.md, R57 and R71).
// A list to pick from: "No goal yet", then each goal by name, as plain text, in the order Home uses.
export function CountsTowardField({ goals, picked, help }: Readonly<{ goals: ReadonlyArray<{ id: string; name: string }>; picked: string; help: string }>) {
  return (
    <div className="f">
      <label className="l" htmlFor="saving-goal">
        Counts toward
      </label>
      {/* The key makes a fresh list when the pick changes, so a refused save shows the goal that was picked (R89). */}
      <select key={picked} className="in" id="saving-goal" name="goal" defaultValue={picked} aria-describedby="saving-goal-help">
        <option value="">No goal yet</option>
        {goals.map((goal) => (
          <option key={goal.id} value={goal.id}>
            {goal.name}
          </option>
        ))}
      </select>
      <p className="h" id="saving-goal-help">
        {help}
      </p>
    </div>
  );
}

// The buttons of a form used after setup (home-set-up.md, R54 and R106): its save button, filled and first, then "Cancel".
// "Cancel" is a link to Home, so what was typed is never sent.
export function SaveOrCancel({ save }: Readonly<{ save: string }>) {
  return (
    <div className="acts">
      <button className="btn pri" type="submit">
        {save}
      </button>
      <Link className="btn" href="/">
        Cancel
      </Link>
    </div>
  );
}
