import type { SavingProblems, SavingTyped } from '@/lib/entries.ts';

// What the step 2 form shows after a save that was refused: each field as typed, and the message beside each refused field (R50).
export type SavingFormState = { typed: SavingTyped; problems: SavingProblems };
