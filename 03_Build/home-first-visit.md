# Home on a first visit: build record

| | |
|---|---|
| Feature | Home on a first visit, with naming the household |
| Specification | [home-first-visit.md](../02_Specification/home-first-visit.md), approved December 22, 2026 |
| State | Built December 22, 2026, and merged December 23, 2026. All 35 acceptance tests pass. In review |
| Packages | None added. The browser tests drive Chrome, Chromium or Edge directly |

This page says what was built, which test covers which requirement, what could not be tested, and what is left for the owner to decide.

Nothing here is live. No hosted database and no hosted copy exist yet, and nothing is released until the forms behind steps 2 and 3 exist.

## 1. What was built

| Part | Where | What it does |
|---|---|---|
| Database script | `db/versions/002-home-first-visit.sql` | Adds the 60 character rule, the `change_log` table and the one step that names a household |
| Household rules | `lib/households.ts` | Checks a typed name, asks the database to save it, and reads what setup has reached |
| The frame | `app/shell.tsx` | The navigation, the top bar, and the menu a phone shows in their place |
| Home | `app/page.tsx` | The title, the Set up heading, and the three steps in the state the household has reached |
| The "?" note | `app/setup-help.tsx` | Opens on a press, on Enter or Space, and under a resting mouse. Closes on Close and on Escape |
| Step 1 form | `app/set-up/household` | One field, its help line, its messages, and the save that runs on the server |
| Short pages | `app/set-up/saving`, `app/set-up/goal`, `app/settings`, `app/savings` | Each says the page is not built yet and leads back to Home |
| Welcome screen | `app/welcome/page.tsx` | "Name your household" now opens the step 1 form |
| Requests from other sites | `proxy.ts` | Refuses any request that changes something and does not come from Fledge's own pages |
| Styles | `app/globals.css` | The measurements of the drawings on the design record |

The first database script is not edited. The first-visit Home replaces the landing page that sign-in left at the same address.

## 2. Which test covers which requirement

The tests are in three files.

| File | Tests | What it runs against |
|---|---|---|
| `tests/home-first-visit.test.mjs` | 10 | The database rules and the app's own check of a name |
| `tests/app/home-first-visit.test.mjs` | 26 | Whole visits through the built app, as a browser with page scripts off would make them |
| `tests/app/home-first-visit-screens.test.mjs` | 10 | The built app in a real browser, at 1440 and 390 pixels |

Every test uses the stand-in for Google and a throwaway Postgres database on the computer that runs it. Every address ends in `.example`.

| Test | Result | Covers | File |
|---|---|---|---|
| T1 | Passes | R1 | App file |
| T2 | Passes | R2, R4, R7, R8 | App file |
| T3 | Passes | R9, R10 | App file |
| T4 | Passes | R3, R4, R11 | App file |
| T5 | Passes | R3, R4, R11 | App file |
| T6 | Passes | R5 | App file |
| T7 | Passes | R12, R13 | App file |
| T8 | Passes | R14 | App file |
| T9 | Passes | R16, R19 | Browser file |
| T10 | Passes | R17, R18 | Browser file |
| T11 | Passes | R17 | Browser file |
| T12 | Passes | R20, R21, R22 | App file |
| T13 | Passes | R21, R22 | App file |
| T14 | Passes | R23 | Browser file |
| T15 | Passes | R24 | App file |
| T16 | Passes | R25, R26, R27, R28, R29 | App file |
| T17 | Passes | R30, R3 | App file |
| T18 | Passes | R31 | App file |
| T19 | Passes | R29, R31 | App file |
| T20 | Passes | R32 | App file and database file |
| T21 | Passes | R33, R36 | App file and database file |
| T22 | Passes | R34, R35 | App file and database file |
| T23 | Passes | R37 | Database file |
| T24 | Passes | R38 | Browser file |
| T25 | Passes | R38 | App file |
| T26 | Passes | R39, R40 | App file |
| T27 | Passes | R40 | App file and database file |
| T28 | Passes | R41 | App file |
| T29 | Passes | Access rules | App file and database file |
| T30 | Passes | Access rules | Database file |
| T31 | Passes | R42, R43, R44 | Browser file |
| T32 | Passes | R45 | Browser file |
| T33 | Passes | R46 | App file |
| T34 | Passes | R47 | App file |
| T35 | Passes | R48 | App file |

Notes on four tests:

- **T10 and T11** use real keys and a real pointer. The browser is told to press Tab, Enter, Escape and Space, and to rest the pointer on the "?".
- **T24** saves a name in a real browser with page scripts switched off. A second test saves one with scripts on.
- **T31** reads the words of each drawing from the design record and compares them with the words on screen. It also measures the sizes the drawings give.
- **T32** measures every pair of text color and the color behind it. It then presses Tab through each page and reads the outline at every stop.

Two requirements have no test of their own, as the specification says. R6 is tested with Home once set up. R15 is part of T31, which measures that nothing sits under the last step.

Three tests go beyond the numbered list. One checks that the second script adds only what the specification names. One checks that a name is not saved when its record cannot be written. One checks the app's own reading of setup.

Four older tests changed, because Home now shows more than a name:

- The sign-in test of Home now follows every link on it, and expects each to open a page.
- The sign-in test for figures on Home now allows the numbers of the three steps, and nothing else.
- The sign-in screens test no longer measures Home. The new browser file does.
- The test of the versioned scripts now expects the `change_log` table.

## 3. What could not be tested, and why

| Not tested | Why | What covers it instead |
|---|---|---|
| A household with a real saving | The savings table is left to a later script | A stand-in table in the tests, with the columns the Database record draws. See question 1 |
| Home once setup has ended (R6) | That screen has its own specification | Nothing yet. Setup cannot end until step 3 exists |
| Goals as a link (R22) | Step 3 is defined with its form | T12 and T13 check that Goals is not a link in every state that can be reached |
| The pages on a hosted copy, over a secure connection | No hosted copy exists yet | The built app, run on the computer for each test run |
| A touch screen | The tests drive a mouse and a keyboard | The note opens on a press, which is what a tap sends. The menu is a standard part of the page |
| Browsers other than Chrome, Chromium or Edge | The checks use one browser | Nothing. The pages use no feature that is new to browsers |
| A screen reader, by ear | No test can listen | The tests read what assistive technology is told: the current step, the page in view, the open note and the refused field |

## 4. Choices made in the build

The specification left these to the build. The owner may change any of them.

| Choice | Reason |
|---|---|
| The form is at one address, `/set-up/household` | A household with no name sees the empty form. One with a name sees it, with the button reading "Save" |
| The save runs as a server step of the page itself | The page can answer with the message and the typed text, with page scripts on or off |
| What was typed is never put in a web address or a cookie | A name of any length comes back in the field, and nothing is left behind |
| The proxy refuses a changing request that is not from Fledge's own pages | One rule covers every form built later. The save checks again itself |
| The app cannot change a household row | It asks the database to name the household for the signed-in person. The database checks who is asking |
| The database removes the spaces around a name too | The rule holds even for a request that skips the app's check |
| A character counts once, as the database counts it | The app and the database agree on what 60 characters means |
| The browser's own field checks are off | Every message is Fledge's own, and reads the same with or without scripts |
| With a message showing, it takes the help line's place | The drawing of a refused field on Entering your information shows it that way |
| "Cancel" is a link | What was typed is never sent |
| The note closes when a resting mouse leaves, unless it was pressed open | A pressed note stays until Close or Escape. A hovered note does not get stuck |
| Focus returns to the "?" after Close as well as after Escape | A keyboard user is left where they were |
| The phone menu is a standard open and close part of the page | It works with page scripts off, and a keyboard opens it |
| A finished step's "Change" is read aloud with its step name | Two buttons on one screen read "Change" |
| A record row is kept when its person is later removed | The row stays, with no person on it. Removing a household removes its rows |

## 5. The built screens beside the drawings

Home and the form were opened in a local run at 1440 and at 390 pixels, in each state, and compared with the drawings. The pictures taken for this were deleted after they were looked at.

The words match the drawings exactly, and T31 checks that on every run. The differences are these:

| Difference | Why |
|---|---|
| "Sign out" in the top bar is 44 pixels tall. The drawing gives it 32 | R44 sets 44 pixels as the least for every button |
| Each line of the navigation is 44 pixels tall. The drawing gives it 40 | R44 sets 44 pixels as the least for every link |
| The form shows the navigation in Home's style, with groups and labels | The specification says the build follows Home |
| On a phone, the household name sits in the open menu, above the person's name | No drawing shows a phone with a named household. See question 4 |
| A refused field has a round warning icon | The drawing shows an icon and does not say which one |

## 6. Points the specification left open

The specification was unclear at these points. Each had a working answer in the build. The owner kept all eight on December 23, 2026, after seeing a picture of each choice.

1. **How should Home ask whether a household has a saving, before the savings table exists?** The specification leaves the table to a later script, yet T5 and T13 need a saving. The build treats a missing table as no saving. The tests make a stand-in table with a household column, as the Database record draws it.
2. **What does Savings in the navigation open, once step 2 is finished?** R21 makes it a link. R48 names step 2, step 3 and Settings, and not Savings. The build gives Savings the same short page.
3. **Should the top bar's "Sign out" and the navigation lines be 44 pixels tall?** The drawings give 32 and 40. R44 gives 44, and the build follows R44.
4. **Where does the household name show on a phone?** R14 puts it in the top bar, which a phone folds into the menu. The build shows it in the open menu.
5. **Is a save recorded when the name did not change?** R40 says each save is recorded. The build records it, with the same name before and after.
6. **Does the help line stay when a message shows?** R28 and R33 do not say. The build follows the drawing of a refused field, where the message takes its place.
7. **What does a signed-in person with no household see?** The access rules say they may not reach Home. Sign-in always gives a household, so the build answers with the page-not-found screen.
8. **What happens to a record row when its person is removed?** The build keeps the row with no person on it. Exporting and deleting records is outside this specification.

## 7. What is not built

- **The forms behind steps 2 and 3.** Their buttons open the short page. They belong to Entering your information.
- **The Savings, Goals and Settings pages.** Each waits for its own design record.
- **Home once set up.** Setup cannot end yet, so the first-visit Home never gives way to it.
- **The savings table.** It is made by the next versioned script that needs it.
- **A screen that shows the record of changes.** The rows are kept so a later screen can show them.

One point for a later change, outside this build. The first database script names its tables without their schema inside the steps the app may run. The second script names each with its schema. The first could be brought in line by a third script.

## 8. What the owner does next

No step here was done in the build. No secret was read, asked for or written, and no database outside the tests was reached.

1. **The eight points** in part 6 are settled. The owner kept each working answer on December 23, 2026.
2. **Apply the second script** when the hosted database exists. Run `npm run db:apply` with the owner's connection, as for the first script.
3. **Hold the release** until the forms behind steps 2 and 3 are built, as decided on December 22, 2026.

## 9. Steps to finish Build

| Step | State |
|---|---|
| Tests written before the code | Done December 22, 2026. The tests were committed first, marked as not done |
| Tests pass | Done December 22, 2026. All 35 acceptance tests pass |
| Automated checks pass | Done December 22, 2026. `npm run check` passes |
