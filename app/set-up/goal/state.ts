import type { GoalProblems, GoalTyped } from '@/lib/entries.ts';

// What the step 3 form shows after a save that was refused: each field as typed, the boxes that were ticked,
// and the message beside each refused field (R50).
export type GoalFormState = { typed: GoalTyped; ticked: string[]; problems: GoalProblems };
