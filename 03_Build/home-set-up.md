# Home once set up: build record

| | |
|---|---|
| Feature | Home once set up, and the five forms reached from it |
| Specification | [home-set-up.md](../02_Specification/home-set-up.md), approved by the owner |
| State | Built December 27, 2026, as the second of two parts. The first part is in [information-entry.md](information-entry.md) |
| Packages | None added. The browser tests drive Chrome, Chromium or Edge directly |

This page says what was built, which test covers which requirement, what could not be tested, and what was chosen where the records were silent.

Nothing here is live. No hosted database and no hosted copy exist yet.

## 1. What was built

| Part | Where | What it does |
|---|---|---|
| Database script | `db/versions/004-home-set-up.sql` | Adds the six steps the app may run, one column, and the wider record of changes |
| Home's figures | `lib/home.ts` | Reads the savings and the goals, and works out every tile, sum and share on each visit |
| The saves | `lib/saves.ts` | Reads what each form opens with, checks what was typed, and asks the database for each save |
| Entry rules | `lib/entries.ts` | The checks of steps 2 and 3 are now shared with the five forms. A balance has its own reader |
| Home | `app/page.tsx`, `app/home-set-up.tsx` | Once setup has ended, Home shows the line, the three tiles, Savings and Goals |
| "Dismiss" | `app/setup-line/dismiss` | Hides the line for the member who pressed it, with or without page scripts |
| The five forms | `app/entry` | The five saves, which run on the server, and the five forms |
| The form pages | `app/savings/add`, `app/savings/[id]/balance`, `app/savings/[id]/edit`, `app/goals/add`, `app/goals/[id]/edit` | Each page has its own address, its trail and its heading |
| Shared fields | `app/set-up/fields.tsx` | The fields of steps 2 and 3, the list of savings to tick, "Counts toward", and the two buttons |
| The frame | `app/shell.tsx` | A form page sends a member to Home until setup has ended |
| Styles | `app/globals.css` | The line, the tiles, the two parts, a row, the bar, and a list to pick from |

The first three database scripts are not edited. The forms of steps 2 and 3 now use the shared fields, and their pages read as before.

The fourth script makes these:

| Made | What it is for |
|---|---|
| `add_saving` | "Add a saving": the saving, its first balance and its goal, in one step |
| `add_balance` | "Update the balance": one more balance. It adds none when the amount and date match the current amount |
| `change_saving` | "Edit the saving": the name, and the goal the saving counts toward |
| `add_goal` | "Add a goal": the goal and its ticked savings, in one step |
| `change_goal` | "Edit the goal": the name, the target, the date, and which savings count toward it |
| `dismiss_setup_line` | "Dismiss": sets the member's own date once, and writes nothing else |
| `ended_member`, `move_saving` | Two helpers. The app's account may not run either one directly |
| `change_log.item_id` | Which saving or goal a row of the record is about. See part 4 |
| A wider `change_log` check | The record now also accepts a target amount, a target date and a goal as the thing changed |

Each step checks who is asking, locks the household row, and refuses to run before setup has ended. The app's account still writes to no table directly.

## 2. Which test covers which requirement

The tests are in three files.

| File | Tests | What it runs against |
|---|---|---|
| `tests/home-set-up.test.mjs` | 24 | The database rules, Home's figures, and the app's own checks |
| `tests/app/home-set-up.test.mjs` | 60 | Whole visits through the built app, as a browser with page scripts off would make them |
| `tests/app/home-set-up-screens.test.mjs` | 10 | The built app in a real browser, at 1440 and 390 pixels |

Every test uses the stand-in for Google and a throwaway Postgres database on the computer that runs it. Every address ends in `.example`.

| Test | Result | Covers | File |
|---|---|---|---|
| T1 | Passes | R1, R51 | App file |
| T2 | Passes | R2, R3, R5, R6 | App file |
| T3 | Passes | R2 | App file |
| T4 | Passes | R4 | App file |
| T5 | Passes | R7 | App file |
| T6 | Passes | R8, R22 | App file |
| T7 | Passes | R9, R10, R11 | App file |
| T8 | Passes | R9 | App file |
| T9 | Passes | R12, R14 | App file, browser file and database file |
| T10 | Passes | R13 | App file and database file |
| T11 | Passes | R15 | App file |
| T12 | Passes | R16 | App file and database file |
| T13 | Passes | R17 | App file and database file |
| T14 | Passes | R18 | App file and database file |
| T15 | Passes | R19, R38 | App file |
| T16 | Passes | R20, R27 | App file and database file |
| T17 | Passes | R21 | App file and database file |
| T18 | Passes | R23, R30 | App file and database file |
| T19 | Passes | R24, R25, R26 | App file and database file |
| T20 | Passes | R28, R31, R47 | App file and browser file |
| T21 | Passes | R29, R31, R32 | App file |
| T22 | Passes | R33, R34, R35 | App file and database file |
| T23 | Passes | R34, R35, R37 | App file and database file |
| T24 | Passes | R36 | Browser file |
| T25 | Passes | R39, R40 | App file and database file |
| T26 | Passes | R41 | App file and database file |
| T27 | Passes | R42 | App file |
| T28 | Passes | R43, R44, R45, R46 | App file |
| T29 | Passes | R46, R54 | App file |
| T30 | Passes | R48, R49 | App file |
| T31 | Passes | R50 | App file and browser file |
| T32 | Passes | R52 | App file and database file |
| T33 | Passes | R53 | App file |
| T34 | Passes | R55, R56, R57, R58, R59 | App file |
| T35 | Passes | R61 | App file and database file |
| T36 | Passes | R60 | App file and database file |
| T37 | Passes | R62 | App file and database file |
| T38 | Passes | R63, R64, R65 | App file |
| T39 | Passes | R67 | App file and database file |
| T40 | Passes | R66, R98 | App file and database file |
| T41 | Passes | R68 | App file and database file |
| T42 | Passes | R69 | App file and database file |
| T43 | Passes | R70, R71, R72, R73 | App file |
| T44 | Passes | R74, R75 | App file and database file |
| T45 | Passes | R76 | App file and database file |
| T46 | Passes | R77, R78, R79, R82 | App file |
| T47 | Passes | R80 | App file and database file |
| T48 | Passes | R83 | App file and database file |
| T49 | Passes | R81 | App file and database file |
| T50 | Passes | R84, R85 | App file |
| T51 | Passes | R86 | App file and database file |
| T52 | Passes | R87 | App file and database file |
| T53 | Passes | R88 | App file and database file |
| T54 | Passes | R89 | App file and browser file |
| T55 | Passes | R90 | Database file |
| T56 | Passes | R91 | Browser file |
| T57 | Passes | R91 | App file |
| T58 | Passes | R92 | App file |
| T59 | Passes | R93, R94 | App file and database file |
| T60 | Passes | R95 | App file and database file |
| T61 | Passes | R96 | App file and database file |
| T62 | Passes | R97 | App file |
| T63 | Passes | Access rules | App file and database file |
| T64 | Passes | Access rules | App file and database file |
| T65 | Passes | Access rules | Database file |
| T66 | Passes | R99, R100, R101, R104 | Browser file |
| T67 | Passes | R102 | Browser file |
| T68 | Passes | R103, R104 | Browser file |
| T69 | Passes | R105, R106 | Browser file |

All 69 acceptance tests pass. Each of the 106 requirements is named by at least one test that passes.

Notes on nine tests:

- **T9** presses "Dismiss" in a real browser with page scripts off, then signs the same person in again as a second browser.
- **T25** cannot store a balance dated January 5, 2027, because the database refuses a date in the future. See part 3.
- **T33** opens nine addresses. The reply is the same page each time, with the same status.
- **T53** has two tests, one for each goal form. In each, two members open the form before either saves.
- **T56** types into each form in a real browser with page scripts off. A second test saves two forms with scripts on.
- **T57** has two tests. One sends "Dismiss" from another site, and one sends each of the five forms.
- **T60** reads the rows of one save in no set order. Rows written in one step share one time.
- **T66** reads the words of each drawing from the design record and compares them with the words on screen.
- **T69** measures every pair of text color and the color behind it, then presses Tab through Home and each form.

Three tests go beyond the numbered list. One checks that the fourth script adds only what this page lists. One checks that a save is not kept when its record cannot be written. One checks Home with four rows at both widths.

Four older tests changed:

- The two tests of the first part that were marked as not done now run, and both pass. They are T36 and T39 of the entry specification.
- The test of the third script now reads the first three scripts from the list, which has a fourth.
- Two tests of the record of changes now read its first eight columns, which are as before.

One test helper changed. The stand-in browser now sends the picked option of a list, as a browser does.

## 3. What could not be tested, and why

| Not tested | Why | What covers it instead |
|---|---|---|
| A balance dated January 5, 2027, shown on Home (T25) | The database refuses a balance dated after today | The date is written by the same code in a test of its own. Home is tested with January 5, 2026, and with a goal's date |
| The arrow of the list "Counts toward" | The browser draws it | The tests check that the field is a list to pick from, with its options in order |
| The calendar icon and the hint of a date field | The browser draws them | The tests check that the field is a date picker |
| A date typed key by key, and a goal picked by keys | The keys depend on the browser and its language | The browser tests set the field's value. The app tests send each value as a browser would |
| The page-not-found screen beside a drawing | No drawing of it exists | T33 checks that it shows, that it is the same each time, and that it tells nothing |
| The pages on a hosted copy, over a secure connection | No hosted copy exists yet | The built app, run on the computer for each test run |
| A touch screen | The tests drive a mouse and a keyboard | Each row to tick is one label, and every control is 44 pixels tall |
| Browsers other than Chrome, Chromium or Edge | The checks use one browser | Nothing |
| A screen reader, by ear | No test can listen | The tests read what assistive technology is told: each label, each button's name with its row, and the bar's share in words |

## 4. Choices made in the build

The records were silent at these points. Each choice is the most cautious reading, and the owner may change any of them.

| Choice | Reason |
|---|---|
| The record of changes has a new column, `item_id` | R62 allows two savings with one name. Without the column, a row could not say which saving it is about |
| Rows written during setup keep that column empty | The third script is not edited. Such a row has the exact time of its saving or goal |
| A saving put on a goal is recorded with the goal's identifier before and after | A goal's name can change later, and two goals may share a name |
| A new goal writes one row for its name, and one row for each ticked saving | R95 lists a new goal, and a saving put on a goal |
| A changed target or date writes a row only when it changed. A saved name writes a row on every save | R95 says "a changed target or date", and "each save of a name" |
| A balance is not written to the record of changes | R94 says each balance carries who entered it and when |
| The database refuses all six steps before setup has ended | R52 closes the forms. The rule then holds whatever the app sends |
| The share shown by the bar is rounded down, and shows 100 percent only when the goal is reached | A goal that still needs money never shows a full bar |
| Two rows with one name are read aloud as "name, row 1" and "name, row 2" | R47 asks that no two buttons read the same. By eye the rows show the name alone |
| A current amount whose member is gone shows no "by" and no name | The member's name is no longer held |
| The sentence under "No goal yet" in the Goals part has no dashed edge | The drawing's dashed edge uses a color that is not among the app's own |
| Each form marks Home as in view in the navigation | The drawings mark Home |
| The form addresses are `/savings/add`, `/savings/[id]/balance`, `/savings/[id]/edit`, `/goals/add` and `/goals/[id]/edit` | R43 to R45 ask that each form has an address of its own, and name none |
| "Dismiss" is sent to `/setup-line/dismiss` | It works as a plain form, with page scripts off |
| Each form names its saving or goal in a hidden field | The field holds an identifier, and nothing a person typed |
| "Cancel" is a link to Home | What was typed is then never sent |
| A goal picked in "Add a saving" that is not the household's own saves nothing | The form shows again with "No goal yet" picked. The form never lists such a goal |
| After the save that R88 refuses, the form shows again with no message | R88 says the saving is marked, as R80 says. No message is drawn |
| On "Edit the goal", a saved target date that has passed is accepted only while it is unchanged | R87 says so. Any other date must be after today |
| The trail of an edit form keeps the saved name while a refused name shows in the field | The trail names the saving or goal that is stored |
| "Today" is the date on the clock every copy of the app shares | The first part chose the same |
| The page-not-found screen is the one the framework gives | The first-visit build uses it already. No drawing of another exists. See part 6 |

## 5. The built screens beside the drawings

The gallery script now takes a picture of every drawing on both design pages. It was run on December 27, 2026.

Each built screen fits its width at 1440 and at 390 pixels. The rows that are not the same are these:

| State | Rows that differ |
|---|---|
| Home once set up, in all three states, on both design pages | "Start", "Money" and "Support" are on the built screen and not in the drawing |
| Each of the five forms | The same three, and the household name in the top bar |
| Name your household, on the entry page | The same three, and "Savings Set up" and "Goals Set up" in the navigation |
| Home with 1 of 3 steps done, on the entry page | The same five, and the "?" button |
| Add your first saving, and Set your first goal | Six rows each, as before this part was built |

Every one of these rows is in the frame around the screen. The drawings show the navigation in an earlier style, with no groups. The form drawings show no household name in the top bar.

Inside the screen itself, the words match the drawings exactly. T66 and T68 check that on every run. Other differences are these:

| Difference | Why |
|---|---|
| "Counts toward" is the browser's own list | The drawing shows a field with an arrow. A browser's list works with page scripts off |
| The date field shows the browser's own hint and calendar icon | The first part chose the same |
| The sentence under "No goal yet" has no dashed edge | See part 4 |
| The design page for entry holds its own drawings of Home once set up | The gallery compares them too. Their words are those of the newer page |

The gallery script changed in three ways. A dashed box is now filled by its place in the drawing, so a label such as "date" is never taken for part of a word. A list shows the option that is picked. An address may name the saving or the goal it opens.

The gallery's calls were not edited. The gallery check fails until each row above has a call, once this feature moves to the Build stage in the process record.

## 6. Points for the owner

1. **The page-not-found screen has no way out.** It is the framework's own page, with no link to Home. R53 asks for it by name, and no drawing of it exists. A drawn page would end this dead end.
2. **The new column in the record of changes.** Part 6 of the specification adds no column. R95 could not be met for two savings with one name without one.
3. **Three columns came with the third script.** The specification says the fourth script adds them. The fourth script therefore adds no table and only one column.
4. **Rows of one save share one time.** A screen that later shows the record cannot order them by time alone.
5. **The drawings show the navigation in an earlier style.** Each gallery row in part 5 needs a call, or the drawings need the newer frame.
6. **The target date and time zones.** The point from the first part holds for both goal forms as well.

## 7. What is not built

- **Home with everything entered.** Its design is parked.
- **The Savings, Goals and Settings pages.** Each still opens the short page that leads back to Home.
- **Removing or closing a saving or a goal.**
- **A screen that shows the record of changes.**
- **A page-not-found screen of the app's own.**

## 8. What the owner does next

No step here was done in the build. No secret was read, asked for or written, and no database outside the tests was reached.

1. **Read the points** in part 6 and the choices in part 4.
2. **Make a call** for each gallery row in part 5.
3. **Apply the third and fourth scripts** when the hosted database exists. Run `npm run db:apply` with the owner's connection.

## 9. Steps to finish Build

| Step | State |
|---|---|
| Tests written before the code | Done for the database file and the app file. Each test was run and seen to fail before its code was written. Three tests of what already held passed at once: T1, T30 and T31 |
| Browser tests | Written after the code. Their first run found two faults, which were fixed. A picked goal was lost after a refused save, and a goal's button sat beside its text on a phone |
| Tests pass | Done December 27, 2026. All 69 acceptance tests pass |
| Automated checks pass | The type check, the lint, the build, both test runs, the text check and the file check pass. The gallery check waits for the calls |
