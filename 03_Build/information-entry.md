# Entering your information: build record

| | |
|---|---|
| Feature | Entering your information: the forms behind setup steps 2 and 3 |
| Specification | [information-entry.md](../02_Specification/information-entry.md), approved December 26, 2026 |
| State | Built December 27, 2026, as the first of two parts. Home once set up is the second part, and is not built yet |
| Packages | None added. The browser tests drive Chrome, Chromium or Edge directly |

This page says what was built, which test covers which requirement, what could not be tested, and what was chosen where the records were silent.

Nothing here is live. No hosted database and no hosted copy exist yet. The specification says these forms are built together with Home once set up, so nothing is released from this part alone.

## 1. What was built

| Part | Where | What it does |
|---|---|---|
| Database script | `db/versions/003-information-entry.sql` | Adds four tables, three columns, the wider record of changes, and the four steps the app may run |
| Entry rules | `lib/entries.ts` | Checks a typed name, amount and date, asks the database for each save, and reads the first saving |
| Household rules | `lib/households.ts` | Now also reads whether setup has ended |
| Step 2 form | `app/set-up/saving` | Three fields, their help lines and messages, and the save that runs on the server |
| Step 3 form | `app/set-up/goal` | Four fields, the list of savings to tick, and the save and the skip that run on the server |
| Shared field | `app/set-up/fields.tsx` | One field with its label, its help line or message, and the fixed "$" for an amount |
| Home | `app/page.tsx` | Step 3 is finished when setup has ended. Part 6 says what Home shows then |
| The frame | `app/shell.tsx` | Goals in the navigation is a link once setup has ended |
| Short page | `app/goals` | Says the Goals page is not built yet, and leads back to Home |
| Styles | `app/globals.css` | The "$" in front of an amount, the date field, and a row for each saving to tick |

The first two database scripts are not edited. The two forms take the place of the short pages that steps 2 and 3 opened before.

The third script makes these:

| Made | What it is for |
|---|---|
| `households.setup_ended_at` | The date setup ended. It is set once and never cleared |
| `savings`, `saving_balances`, `goals`, `goal_savings` | The four tables of part 6 of the specification, each with its household on every row |
| `savings.created_at`, `goals.created_at`, `household_members.setup_line_dismissed_at` | Three columns the specification of Home once set up needs. No step here reads or sets the third |
| `add_first_saving`, `change_first_saving`, `set_first_goal`, `skip_first_goal` | The four saves. Each checks who is asking, and records the save in the same step |

## 2. Which test covers which requirement

The tests are in three files.

| File | Tests | What it runs against |
|---|---|---|
| `tests/information-entry.test.mjs` | 22 | The database rules and the app's own checks of a name, an amount and a date |
| `tests/app/information-entry.test.mjs` | 46 | Whole visits through the built app, as a browser with page scripts off would make them |
| `tests/app/information-entry-screens.test.mjs` | 7 | The built app in a real browser, at 1440 and 390 pixels |

Every test uses the stand-in for Google and a throwaway Postgres database on the computer that runs it. Every address ends in `.example`.

| Test | Result | Covers | File |
|---|---|---|---|
| T1 | Passes | R1 | App file |
| T2 | Passes | R2, R3, R6 to R10 | App file |
| T3 | Passes | R11, R12, R13 | App file and browser file |
| T4 | Passes | R4 | App file |
| T5 | Passes | R4 | App file |
| T6 | Passes | R14 | App file and database file |
| T7 | Passes | R15 | App file |
| T8 | Passes | R16, R17 | App file and database file |
| T9 | Passes | R16 | App file and database file |
| T10 | Passes | R18, R20, R59 | App file and database file |
| T11 | Passes | R19, R20 | App file and database file |
| T12 | Passes | R20 | App file and database file |
| T13 | Passes | R21 | App file and database file |
| T14 | Passes | R22 | App file and database file |
| T15 | Passes | R23 | App file and database file |
| T16 | Passes | R50 | App file, browser file and database file |
| T17 | Passes | R51 | App file and browser file |
| T18 | Passes | R52 | Database file |
| T19 | Passes | R53 | Browser file |
| T20 | Passes | R53 | App file |
| T21 | Passes | R54 | App file |
| T22 | Passes | R24 | App file and database file |
| T23 | Passes | R25, R27 | App file |
| T24 | Passes | R26 | App file and database file |
| T25 | Passes | R27, R28, R30 | App file and database file |
| T26 | Passes | R29 | App file and database file |
| T27 | Passes | R31 to R34, R37 | App file |
| T28 | Passes | R34, R35 | App file |
| T29 | Passes | R38, R45 | App file and database file |
| T30 | Passes | R35, R38 | App file and database file |
| T31 | Passes | R39, R45 | App file, browser file and database file |
| T32 | Passes | R40 | App file |
| T33 | Passes | R41, R42, R43, R44 | App file and database file |
| T34 | Passes | R44 | App file and database file |
| T35 | Passes | R36 | App file and database file |
| T36 | Passes in part | R5 and R67 pass. R47 and R48 wait for Home once set up | App file |
| T37 | Passes | R49 | App file |
| T38 | Passes | R46 | App file and database file |
| T39 | Passes in part | R47: setup has ended for every member. What Home then shows waits for Home once set up | App file |
| T40 | Passes | R55, R57 | App file and database file |
| T41 | Passes | R56, R57 | App file and database file |
| T42 | Passes | R57 | App file and database file |
| T43 | Passes | R58 | App file |
| T44 | Passes | Access rules | App file and database file |
| T45 | Passes | Access rules | App file and database file |
| T46 | Passes | Access rules | Database file |
| T47 | Passes | R60, R61, R62, R63 | Browser file |
| T48 | Passes | R64, R65 | Browser file |
| T49 | Passes | R66 | App file |

Of the 67 requirements, 65 are covered by a test that passes. R47 and R48 are covered in part, as the next paragraph says.

T36 and T39 each have a second test, marked as not done. Each asks that Home shows no setup steps once setup has ended. Both fail today, and the mark keeps the checks passing. The build of Home once set up removes the mark.

Notes on six tests:

- **T19** saves each form in a real browser with page scripts switched off. A second test does the same with scripts on, and presses "Skip for now" both ways.
- **T24** writes the extra balances straight to the table, with the time each was entered set by the test.
- **T35** needs a saving that counts toward another goal. The step 3 form closes when setup ends, so the test writes that goal and its link itself.
- **T43** opens each screen of this specification that shows a name. A saved goal's name first shows on Home once set up, which tests it again.
- **T47** reads the words of each drawing from the design record and compares them with the words on screen. It also measures what R62 and R63 set.
- **T48** measures every pair of text color and the color behind it, and the edge of every typed field. It then presses Tab through each form.

Three tests go beyond the numbered list. One checks that the third script adds only what the two specifications name. One checks that a save is not kept when its record cannot be written. One checks each save through the app's own code.

Five older tests changed, because the forms now exist:

- The Home test of the short pages now covers Settings only. Steps 2 and 3 open their forms.
- The Home browser test returns from step 2 through "Cancel", where it used the short page's link.
- The test of the second script no longer expects the savings table to be missing. Its reading of setup now includes whether setup has ended.
- The test of the versioned scripts now expects the four new tables.
- The stand-in for the savings table is gone. Its helper keeps its name, and writes a saving and a balance to the real tables.

One test helper changed as well. The stand-in browser now sends a box only when it is ticked, and never one that is switched off.

## 3. What could not be tested, and why

| Not tested | Why | What covers it instead |
|---|---|---|
| Home once setup has ended (R47, R48) | That screen is the second part of this build | Two tests are written and marked as not done. T36 checks that no short page stands in |
| The calendar icon of the date field (R12) | The browser draws it, and no test can see inside the field | T3 checks that the field is a date picker with a calendar to open. The built screen was looked at |
| A date typed key by key in a real browser | The keys a date picker takes depend on the browser's language | The browser tests set the field's value. The app tests send each date as a browser would |
| The edge of the box to tick (R64) | The browser draws the box | The row is measured for its height and its words. The typed fields have their edges measured |
| The pages on a hosted copy, over a secure connection | No hosted copy exists yet | The built app, run on the computer for each test run |
| A touch screen | The tests drive a mouse and a keyboard | Each row to tick is one label, so a tap anywhere on it ticks the box |
| Browsers other than Chrome, Chromium or Edge | The checks use one browser | Nothing. The date picker is the one part that each browser draws its own way |
| A screen reader, by ear | No test can listen | The tests read what assistive technology is told: the label, the refused field and the message tied to it |

## 4. Choices made in the build

The records were silent at these points. Each choice is the most cautious reading, and the owner may change any of them.

| Choice | Reason |
|---|---|
| "Today" is the date on the clock every copy of the app shares, which is the UTC date | With page scripts off, the app cannot know a person's time zone |
| A saving's date may be that date or the day after it | R23 gives one day of margin, so no time zone is refused its own today |
| A target date must be later than that date, with no margin | R44 refuses today. In the evening, a person west of that clock is refused their own tomorrow. See part 7 |
| "1250." is taken as 1250.00, and ".5" is refused | R18 asks for digits first, with up to two digits after the point |
| Commas are taken only between thousands | "1,250.50" is accepted. "12,50" and "1,2,5,0" are refused as not a number |
| Spaces around an amount are removed | A figure pasted from a statement often carries one |
| A target of 1 billion or more shows "Enter an amount under 1 billion." | R42 follows R20, and the specification gives a target no wording of its own |
| A target date that does not exist shows "Enter a target date." | R44 gives no other wording for it |
| The step 2 form carries whether it was opened as new or through "Change" | R24 says a save as new adds nothing once a saving exists. The form holds nothing a person typed |
| "Save and finish" and "Skip for now" are told apart by the button pressed | One form holds both, and each works with page scripts off |
| The refused field's icon is the round one of step 1 | The drawing shows a triangle. The owner approved step 1 with the round icon |
| The database refuses a step out of order | A saving needs a household name, and a goal needs a saving, whatever the app sends |
| The database does not check the target date | Part 6 says the app refuses a past date and the table does not |
| The first saving cannot be changed through step 2 once setup has ended | R5 closes the form. Home once set up has its own forms for it |
| A ticked saving that is not the household's own is left out | The form never lists one. The database refuses it as well |
| A ticked saving that already counts toward a goal saves nothing | The form shows again with that saving marked. No message is added, because none is drawn |
| "Save and finish" writes one row to the record of changes, for the goal | R57 lists adding a goal. The end of setup is on the household row |
| "Skip for now" writes one row: the thing changed is setup, and the value after is "goal skipped" | R57 asks for a row. Nothing shows these words to a person |
| A balance is not written to the record of changes | R56 says each balance carries who entered it and when |
| The record of changes got no new column | Part 6 widens what it accepts, and adds no column. See part 7 |
| An amount column holds 11 digits, two of them after the point | It fits 999,999,999.99 exactly |
| The same-household rule for a link is a key on the saving, the goal and their household | The database then refuses a link across two households |
| The date field shows its outline while any part of it has focus | A browser moves focus through the parts of a date one at a time |
| Goals in the navigation opens a short page | The specification says so in part 10, until the Goals page is built |

## 5. The built screens beside the drawings

Both forms were opened in a local run at 1440 and at 390 pixels, and compared with the drawings. The pictures taken for this were deleted after they were looked at.

The words match the drawings exactly, and T47 checks that on every run. The differences left are these:

| Difference | Why |
|---|---|
| The forms show the navigation in Home's style, with groups and labels | The specification says the build follows Home |
| A refused field has a round warning icon | Step 1 uses it. The drawing shows a triangle |
| The date field shows the browser's own hint and calendar icon | R12 asks for the browser's own date picker |
| The box to tick is the browser's own, in the purple of the filled button when ticked | The drawing shows an empty box only |
| Step 3 lists one saving on a first setup | The drawing shows two, one of them already counting toward another goal. That state cannot be reached before setup ends |

The gallery has no picture of these two forms yet. Its check fails until the pictures are taken again, because the app changed.

## 6. What Home shows once setup has ended

The specification says Home then shows Home once set up, and that no page stands in for it. That screen is the second part of this build.

Until it is built, Home keeps the first-visit page with all three steps marked Done. No wording is added. The spot is marked in `app/page.tsx` with R2 of the specification of Home once set up.

On that page, "Change" on steps 2 and 3 leads back to Home, as R5 says. This state is never released. The second part replaces it before any release.

## 7. Points for the owner

1. **The target date and time zones.** A person west of the shared clock is refused their own tomorrow as a target date, for a few hours each evening. Giving the target date a day of margin would instead accept today for some people. R44 does not say which is wanted.
2. **Which saving a record row is about.** The record of changes holds the name before and after, and no identifier. Home once set up allows two savings with one name. Its build may need a column for the saving or the goal.
3. **Three columns came early.** The specification of Home once set up says its fourth script adds them. They are in the third script, so that build changes no table.
4. **The first-visit Home specification, R48.** It gave steps 2 and 3 a short page. R3 of this specification replaces that, and the older test was changed to match.

## 8. What is not built

- **Home once set up**, and the five forms reached from it. They are the second part.
- **The step that dismisses the line** on Home once set up. Its column exists, and nothing sets it.
- **The Savings, Goals and Settings pages.** Each waits for its own design record.
- **Removing or closing a saving or a goal.**
- **A screen that shows the record of changes.** The rows are kept so a later screen can show them.

## 9. What the owner does next

No step here was done in the build. No secret was read, asked for or written, and no database outside the tests was reached.

1. **Read the points** in part 7 and the choices in part 4.
2. **Apply the third script** when the hosted database exists. Run `npm run db:apply` with the owner's connection, as for the first two.
3. **Hold the release** until Home once set up is built, as the specification says.

## 10. Steps to finish Build

| Step | State |
|---|---|
| Tests written before the code | Not shown by this record. The tests and the code of the forms were written in one sitting, and neither is committed yet. The two tests of Home once set up are written ahead of its code, and marked as not done |
| Tests pass | Done December 27, 2026, for this part. 47 acceptance tests pass, and T36 and T39 pass in part |
| Automated checks pass | Not done. The gallery check fails until the pictures are taken again. Every other check that was run passes |
