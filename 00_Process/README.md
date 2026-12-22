# 00 Process

Every feature moves through the same six stages, in order. It moves on only when every step of its current stage is marked complete.

## The stages

| Stage | What happens | Steps that must be complete |
|---|---|---|
| 01 Design | Mockups, options and decisions | Mockup agreed. Open questions answered. Standards listed. Access defined. Data storage defined. Checked at desktop and phone widths. Owner approves. |
| 02 Specification | The design is written up as requirements | Requirements written. Acceptance tests described. Access rules written. Data model written. Owner approves. |
| 03 Build | Tests first, then the code that passes them | Tests written before the code. Tests pass. Automated checks pass. |
| 04 Review | The work is checked by someone who did not write it | Second review done. Built screen matches the mockup. Owner approves. |
| 05 Release | The feature goes live | Release notes written. Release checklist done. Live and being watched. |
| 06 Learn | What the work taught is kept | Lessons written down. Lessons fed back into Design. |

A stage folder is created when the first feature enters that stage.

## How a step is marked complete

The record for every feature is in [`features.json`](features.json). The stages and their steps are in [`stages.json`](stages.json).

[`index.html`](index.html) shows all of this as one page. It is built from the records, never edited by hand.

See where everything stands:

```
npm run stages
```

Mark a step complete. Today's date is recorded with it:

```
node scripts/stages.mjs done home-first-visit mockup-agreed "Agreed in review"
```

Move a feature to its next stage:

```
node scripts/stages.mjs advance home-first-visit
```

If any step is still open, the move is refused and the open steps are named.

## What counts as complete

- A step is complete when it has a date, or when it is marked as not needed with a reason.
- A step cannot be marked in a stage the feature has not reached.
- A feature cannot sit in a stage while an earlier stage has an open step.
- A feature that follows another cannot move on before it. Sign-in comes before Home, for example.

## What is tracked for each feature

- Its place in the order, and the feature it follows.
- Every step of every stage it has reached.
- The data it shows or collects, where each item comes from, and how it is stored. Storage stays marked as undecided until the data model is written.

## Decisions

The owner's decisions are kept in [`decisions.md`](decisions.md), in the owner's own words and with their dates. A design record explains a decision. That page keeps the words that made it.

## Sprints

Work is planned in two-week sprints, numbered from 000. The record is in [`sprints.json`](sprints.json).

Each sprint has a goal, a list of items and three steps: the owner agrees the plan, a sprint review is held, and the lessons are written down. A sprint cannot start until its plan is agreed.

Sprints run back to back, and each is planned at 14 days. A sprint that finishes its work may close early, and the next one starts the day after. A check refuses a sprint that overlaps another, skips a number, leaves a gap or runs longer than 14 days:

```
node scripts/sprints.mjs check
```

These rules are checked before every commit and again on GitHub, so the record cannot be edited by hand to skip a stage.
