import Link from 'next/link';
import { money, shortDay } from '@/lib/home.ts';
import type { Home, HomeGoal, HomeSaving } from '@/lib/home.ts';

// Home once set up. It follows the drawings on 01_Design/screens/4-home-set-up.html.
// The R numbers point at 02_Specification/home-set-up.md.
// R4: nothing is typed here. R42: every name and figure was typed by a member, given by Google, or worked out from those.

function Tick() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 12L10 17L19 7" />
    </svg>
  );
}

// R17 and R18: "across 1 saving", or "across 2 savings" with the true count.
const across = (count: number, one: string) => `across ${count} ${count === 1 ? one : `${one}s`}`;

// R47: a row's buttons are read aloud with the name of its saving or goal, and two rows never read the same.
// Two savings may share a name (R62). The second of them is then read with its place in the list as well.
function readNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  for (const name of names) seen.set(name, (seen.get(name) ?? 0) + 1);
  return names.map((name, index) => ((seen.get(name) ?? 0) > 1 ? `${name}, row ${index + 1}` : name));
}

// R15: a tile is not a button or a link.
function Tile({ label, value, note, words }: Readonly<{ label: string; value: string; note: string; words?: boolean }>) {
  return (
    <div className="fig">
      <span className="k">{label}</span>
      <span className={words ? 'v words' : 'v'}>{value}</span>
      <span className="s">{note}</span>
    </div>
  );
}

// R24 to R28: one saving, with its current amount, when and by whom it was entered, and the goal it counts toward.
function SavingRow({ saving, read }: Readonly<{ saving: HomeSaving; read: string }>) {
  const updated = saving.date === '' ? '' : `Updated ${shortDay(saving.date)}${saving.by === null ? '' : ` by ${saving.by}`}. `;
  const counts = saving.goalName === null ? 'Counts toward no goal yet.' : `Counts toward ${saving.goalName}.`;
  return (
    <li className="entry">
      <div className="txt">
        <span className="entryName">{saving.name}</span>
        <span className="amount">{saving.amount === '' ? '' : money(saving.amount)}</span>
        <span className="fine">{`${updated}${counts}`}</span>
      </div>
      <Link className="btn" href={`/savings/${saving.id}/balance`} aria-label={`Update balance: ${read}`}>
        Update balance
      </Link>
      <Link className="btn" href={`/savings/${saving.id}/edit`} aria-label={`Edit saving: ${read}`}>
        Edit saving
      </Link>
    </li>
  );
}

// R31 to R37: one goal, with its bar and its sentence. A goal that is reached, or whose date has passed, shows the same row.
function GoalRow({ goal, read }: Readonly<{ goal: HomeGoal; read: string }>) {
  return (
    <li className="entry">
      <div className="txt">
        <span className="entryName">{goal.name}</span>
        {/* R35: the bar is filled by the share of the target that is saved, and the same share is given in words. */}
        <div className="track" role="img" aria-label={`${goal.percent} percent of the target is saved.`}>
          <span className="fill" style={{ width: `${goal.percent}%` }} />
        </div>
        <span className="fine">{`${money(goal.saved)} saved of ${money(goal.target)}, by ${shortDay(goal.date)}. ${money(goal.needed)} still needed.`}</span>
      </div>
      <Link className="btn" href={`/goals/${goal.id}/edit`} aria-label={`Edit goal: ${read}`}>
        Edit goal
      </Link>
    </li>
  );
}

// R5 and R7: the title with the household name under it, then the line while it shows, the tiles, Savings and Goals.
export function HomeSetUp({ household, home }: Readonly<{ household: string | null; home: Home }>) {
  const { tiles, savings, goals } = home;
  const savingReads = readNames(savings.map((saving) => saving.name));
  const goalReads = readNames(goals.map((goal) => goal.name));
  return (
    <>
      <div className="homeHead">
        <h1>Home</h1>
        {household === null ? null : <p className="sub">{household}</p>}
      </div>
      <div className="wide">
        {home.lineDismissed ? null : (
          // R9 to R11: the line that confirms setup, with a tick and "Dismiss". Its words say whether a goal exists.
          <div className="doneLine">
            <p className="msg">
              <Tick />
              {goals.length ? 'Setup is complete. Savings and Goals are switched on.' : 'Setup is complete. Savings is switched on. Add a goal when you are ready.'}
            </p>
            {/* R12: a plain form, so "Dismiss" works with page scripts switched off. */}
            <form action="/setup-line/dismiss" method="post">
              <button className="btn" type="submit">
                Dismiss
              </button>
            </form>
          </div>
        )}
        <div className="tiles">
          <Tile label="Total saved" value={money(tiles.total)} note={across(tiles.savings, 'saving')} />
          {tiles.needed === null ? (
            // R19: with no goal there is no figure to show.
            <Tile label="Still needed for goals" value="No goal yet" note="Add one to see what it needs." words />
          ) : (
            <Tile label="Still needed for goals" value={money(tiles.needed)} note={across(tiles.goals, 'goal')} />
          )}
          <Tile label="Last updated" value={tiles.lastDate === null ? '' : shortDay(tiles.lastDate)} note={tiles.lastBy === null ? '' : `by ${tiles.lastBy}`} />
        </div>
        <section className="part" aria-labelledby="savings-part">
          <div className="partHead">
            <h2 id="savings-part">Savings</h2>
            {/* R8: the one filled button on the screen. */}
            <Link className="btn pri" href="/savings/add">
              Add a saving
            </Link>
          </div>
          <ul className="rows">
            {savings.map((saving, index) => (
              <SavingRow key={saving.id} saving={saving} read={savingReads[index]} />
            ))}
          </ul>
        </section>
        <section className="part" aria-labelledby="goals-part">
          <div className="partHead">
            <h2 id="goals-part">Goals</h2>
            <Link className="btn" href="/goals/add">
              Add a goal
            </Link>
          </div>
          {goals.length ? (
            <ul className="rows">
              {goals.map((goal, index) => (
                <GoalRow key={goal.id} goal={goal} read={goalReads[index]} />
              ))}
            </ul>
          ) : (
            // R38: with no goal, the part says what a goal is. It shows no row and no bar.
            <p className="none">No goal yet. A goal has a name, a target amount and a date, and your savings can count toward it.</p>
          )}
        </section>
      </div>
    </>
  );
}
