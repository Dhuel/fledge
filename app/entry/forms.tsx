'use client';

import { useActionState } from 'react';
import type { GoalToPick, SavedGoal, SavedSaving, SavingToTick } from '@/lib/saves.ts';
import { AmountField, CountsTowardField, GoalFields, SaveOrCancel, SavingNameField, SavingsToTick, TrueDateField } from '../set-up/fields.tsx';
import { saveBalance, saveGoalChanges, saveNewGoal, saveNewSaving, saveSavingChanges } from './actions.ts';

// The five forms used after setup. Each follows its drawing on 01_Design/screens/3-information-entry.html.
// The R numbers point at 02_Specification/home-set-up.md.
// The browser's own checks are off on each form, so every message is Fledge's own and reads the same with or without scripts.

// "Add a saving" (R56 to R59): the three fields of step 2, then "Counts toward".
// The typed fields are empty on opening, and "No goal yet" is picked.
export function AddSavingForm({ goals }: Readonly<{ goals: GoalToPick[] }>) {
  const [state, save] = useActionState(saveNewSaving, { typed: { name: '', amount: '', date: '' }, goal: '', problems: {} });
  return (
    <form className="formCard" action={save} noValidate>
      <SavingNameField typed={state.typed.name} message={state.problems.name} />
      <AmountField typed={state.typed.amount} message={state.problems.amount} />
      <TrueDateField typed={state.typed.date} message={state.problems.date} />
      <CountsTowardField goals={goals} picked={state.goal} help="Pick one goal, or No goal yet. A saving counts toward one goal at most." />
      <SaveOrCancel save="Save saving" />
    </form>
  );
}

// Says which saving or goal a form is about. It holds nothing a person typed.
function Item({ id }: Readonly<{ id: string }>) {
  return <input type="hidden" name="item" value={id} />;
}

// "Update the balance" (R64, R65): the amount and the date it was true. Both are empty on opening.
export function BalanceForm({ savingId }: Readonly<{ savingId: string }>) {
  const [state, save] = useActionState(saveBalance, { typed: { amount: '', date: '' }, problems: {} });
  return (
    <form className="formCard" action={save} noValidate>
      <Item id={savingId} />
      <AmountField typed={state.typed.amount} message={state.problems.amount} help="The balance as it stands now. The earlier amount is kept." />
      <TrueDateField typed={state.typed.date} message={state.problems.date} />
      <SaveOrCancel save="Save balance" />
    </form>
  );
}

// "Edit the saving" (R71 to R73): the saved name, and the goal the saving counts toward.
// It has no amount and no date. Those are changed with "Update balance".
export function EditSavingForm({ saving, goals }: Readonly<{ saving: SavedSaving; goals: GoalToPick[] }>) {
  const [state, save] = useActionState(saveSavingChanges, { name: saving.name, goal: saving.goalId ?? '', problems: {} });
  return (
    <form className="formCard" action={save} noValidate>
      <Item id={saving.id} />
      <SavingNameField typed={state.name} message={state.problems.name} help="What you call it. Changing the name keeps every earlier amount." />
      <CountsTowardField goals={goals} picked={state.goal} help="Pick one goal, or No goal yet. Moving a saving changes both goals at once." />
      <SaveOrCancel save="Save changes" />
    </form>
  );
}

// "Add a goal" (R78 to R82): the four fields of step 3. The typed fields are empty, and no box is ticked.
// It has two buttons, and no "Skip for now".
export function AddGoalForm({ savings }: Readonly<{ savings: SavingToTick[] }>) {
  const [state, save] = useActionState(saveNewGoal, { typed: { name: '', target: '', date: '' }, ticked: [], problems: {}, savings: null });
  return (
    <form className="formCard" action={save} noValidate>
      <GoalFields typed={state.typed} problems={state.problems} />
      {/* R80 and R88: a saving that counts toward another goal cannot be ticked, and says why. */}
      <SavingsToTick savings={state.savings ?? savings} ticked={state.ticked} />
      <SaveOrCancel save="Save goal" />
    </form>
  );
}

// "Edit the goal" (R85): the four fields hold the saved name, target amount and target date.
// The savings that count toward this goal are ticked.
export function EditGoalForm({ goal, savings }: Readonly<{ goal: SavedGoal; savings: SavingToTick[] }>) {
  const ticked = savings.filter((saving) => saving.ticked).map((saving) => saving.id);
  const [state, save] = useActionState(saveGoalChanges, { typed: { name: goal.name, target: goal.target, date: goal.date }, ticked, problems: {}, savings: null });
  return (
    <form className="formCard" action={save} noValidate>
      <Item id={goal.id} />
      <GoalFields typed={state.typed} problems={state.problems} />
      {/* R80 and R88: a saving that counts toward another goal cannot be ticked, and says why. */}
      <SavingsToTick savings={state.savings ?? savings} ticked={state.ticked} />
      <SaveOrCancel save="Save changes" />
    </form>
  );
}
