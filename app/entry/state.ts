import type { BalanceProblems, BalanceTyped, GoalProblems, GoalTyped, SavingProblems, SavingTyped } from '@/lib/entries.ts';
import type { SavingToTick } from '@/lib/saves.ts';

// What each form used after setup shows after a save that was refused: each field as typed,
// and the message beside each refused field (02_Specification/home-set-up.md, R89).

// "Add a saving". `goal` is the goal picked under "Counts toward", or empty for "No goal yet".
export type AddSavingState = { typed: SavingTyped; goal: string; problems: SavingProblems };

// "Update the balance".
export type BalanceState = { typed: BalanceTyped; problems: BalanceProblems };

// "Edit the saving".
export type EditSavingState = { name: string; goal: string; problems: { name?: string } };

// "Add a goal" and "Edit the goal". `savings` is the list read again after a save that R88 refused, or null.
export type GoalState = { typed: GoalTyped; ticked: string[]; problems: GoalProblems; savings: SavingToTick[] | null };
