# Entering your information: specification

| | |
|---|---|
| Feature | Entering your information: the forms behind setup steps 2 and 3 |
| Design record | [3. Entering your information](../01_Design/screens/3-information-entry.html), approved December 21, 2026 |
| State | Approved by the owner on December 26, 2026 |
| Sprint | 001, Data and sign-in |

This page says what the forms behind steps 2 and 3 do, and what ends setup. It also says how they are tested, who may do what, and what is stored. The owner approved it on December 26, 2026. Its build waits for the specification of Home once set up, because the two are built together.

## 1. What was already decided

| Decision | Where it is recorded |
|---|---|
| Each setup step has its own screen. Saving a step opens the next one. | Entering your information design record |
| Step 3 can be saved or skipped. Either way setup ends and Home once set up opens. | Entering your information design record |
| "Cancel" returns to Home and saves nothing. Steps already saved stay saved. | Entering your information design record |
| A ticked step on Home has a "Change" button, which opens that step with its saved values. | Entering your information design record |
| A saving is a name, an amount and the date the amount was true. | Entering your information design record |
| A balance is never overwritten. Each new amount adds a row, and earlier rows are kept. | Database design record |
| A saving counts toward one goal at most. | Database design record, Q9 |
| Amounts are stored as exact decimal numbers. | Database design record |
| Every household uses United States dollars for now, shown as a fixed sign in front of each amount. | Database design record |
| Every member of a household can change it, and each change is recorded. | Sprint 001 plan |
| An error is written in words beside its field. Color is never the only signal. | Entering your information design record |
| Removing a saving or a goal waits for the Savings, Goals and Settings pages. | Entering your information design record |
| Nothing is released until these forms exist. | Decisions ledger, December 22, 2026 |
| Nothing shown is invented, and there is no sample household. | Decisions ledger, December 21, 2026 |

## 2. What this page covers

It covers three things:

- The form behind step 2, "Add your first saving".
- The form behind step 3, "Set your first goal", with its "Skip for now" button.
- What ends setup, and how that is remembered.

It does not cover the five forms used after setup. They are reached from Home once set up, and are specified with that screen. Part 8 lists them.

It finishes one requirement of the [first-visit Home specification](home-first-visit.md). That page left step 3 undefined, and R67 here defines it.

## 3. Requirements

Each requirement has a number, so a test and a line of code can point back to it. The numbers are this page's own.

### Reaching the forms

| No. | Requirement |
|---|---|
| R1 | Both forms need a session. A visitor without one is sent to the sign-in screen. |
| R2 | "Add a saving" on Home opens the step 2 form. "Set a goal" opens the step 3 form. Each has its own address. |
| R3 | These forms take the place of the short pages that the first-visit Home gave steps 2 and 3. |
| R4 | A step cannot be opened before the step in front of it is finished. The person is sent to Home, where the current step is marked. |
| R5 | Once setup has ended, the address of either form sends the person to Home. |

### Step 2: the first saving

| No. | Requirement |
|---|---|
| R6 | The form shows the trail "Home / Set up / Step 2 of 3" and the heading "Add your first saving". |
| R7 | It has three fields: "Name of the saving", "Amount" and "Date the amount was true". Each label stays visible above its field. |
| R8 | Under the name is the line: "What you call it, such as the account or the pot it sits in." |
| R9 | Under the amount is the line: "The balance as it stands. Type the figure from your own statement." |
| R10 | Under the date is the line: "Today, unless you are reading it from an older statement." |
| R11 | A fixed "$" shows in front of the amount. It is not typed, and it is not stored with the amount. |
| R12 | The date field uses the browser's own date picker and shows a calendar icon. |
| R13 | All three fields are empty on a first visit. No value is filled in for the person. |
| R14 | "Save and continue" saves the saving and its first balance in one step, and opens step 3. |
| R15 | "Cancel" returns to Home and saves nothing. |
| R16 | Spaces around the name are removed. A name left empty is refused with "Enter a name for the saving." |
| R17 | A name longer than 60 characters is refused with "Use 60 characters or fewer." |
| R18 | An amount is digits, with an optional point and up to two digits after it. Commas between thousands are accepted and removed. |
| R19 | An amount left empty, or one that is not such a number, is refused with "Enter an amount. Use numbers only." |
| R20 | An amount may be zero. It may not be below zero, and it may not be 1 billion or more. The second is refused with "Enter an amount under 1 billion." |
| R21 | A date left empty, or one that is not a real date, is refused with "Enter the date the amount was true." |
| R22 | A date later than today, or before January 1, 1900, is refused with "Use today or an earlier date." |
| R23 | "Today" allows one day of margin, so no time zone is refused its own today. |
| R24 | The step 2 form never makes a second saving. If the household already has one, a save as new adds nothing and opens Home. |

### Changing step 2

| No. | Requirement |
|---|---|
| R25 | Opened through "Change" on Home, the form holds the saved name, the current amount and its date. |
| R26 | The current amount is the balance with the latest date. Between two with the same date, it is the one entered last. |
| R27 | Opened through "Change", the button reads "Save". It saves and returns to Home. |
| R28 | A changed name renames the saving and keeps every balance. |
| R29 | A changed amount or date adds a new balance. The earlier balance is kept and never altered. |
| R30 | A save that changes neither the amount nor the date adds no balance. |

### Step 3: the first goal

| No. | Requirement |
|---|---|
| R31 | The form shows the trail "Home / Set up / Step 3 of 3" and the heading "Set your first goal". |
| R32 | It has four fields: "Name of the goal", "Target amount", "Target date" and "Savings that count toward this goal". |
| R33 | The help lines read: "What you are saving toward.", "How much the goal needs in all." and "When you want to reach it." |
| R34 | The last field lists each saving of the household by name, with a box to tick. Under it is: "A saving counts toward one goal at most." |
| R35 | No box is ticked for the person. A goal may be saved with no saving ticked. |
| R36 | A saving that already counts toward another goal cannot be ticked. It shows "Already counts toward another goal". |
| R37 | The form has three buttons, in this order: "Save and finish", "Skip for now" and "Cancel". Only the first is filled. |
| R38 | "Save and finish" saves the goal and its ticked savings in one step, ends setup, and opens Home. |
| R39 | "Skip for now" saves no goal, ends setup, and opens Home. What was typed is not checked and not kept. |
| R40 | "Cancel" returns to Home and saves nothing. Setup has not ended, and step 3 is still the current step. |
| R41 | The goal's name follows the rules of R16 and R17. Left empty, it is refused with "Enter a name for the goal." |
| R42 | The target amount follows R18 and R20, and must be above zero. |
| R43 | A target left empty or not a number is refused with "Enter a target amount. Use numbers only." A target of zero is refused with "Enter a target above zero." |
| R44 | A target date left empty is refused with "Enter a target date." One that is today or earlier is refused with "Use a date after today." |

### What ends setup

| No. | Requirement |
|---|---|
| R45 | Setup has ended when the household holds the date it ended. "Save and finish" and "Skip for now" each set that date. |
| R46 | The date is set once. It is never cleared, and removing a goal later does not restart setup. |
| R67 | Step 3 is finished when setup has ended. This completes R3 of the first-visit Home specification. |
| R47 | Once setup has ended, Home no longer shows the setup steps. It shows Home once set up, for every member of the household. |
| R48 | No page stands in for Home once set up. These forms are built together with that screen, and Home shows it as soon as setup has ended. |
| R49 | Once setup has ended, Goals in the navigation is a link with no label. That holds whether the goal was saved or skipped. |

### Every save

| No. | Requirement |
|---|---|
| R50 | Every problem on a form shows at once, each beside its own field. The person stays on the form, and what they typed is still there. |
| R51 | A message is written in words, with an icon and a thicker edge on the field. It takes the help line's place while it shows. |
| R52 | Each value is checked on the server and again by the database. A check in the browser is never the only one. |
| R53 | Each form saves without page scripts. A request from another site is refused. |
| R54 | What a person typed is never put in a web address or a cookie. |
| R55 | Every member of the household may use these forms. |
| R56 | Each balance carries who entered it and when. |
| R57 | Adding a saving, renaming it, adding a goal and skipping the goal are each recorded: who, when, and the values before and after. |
| R58 | A name is shown exactly as typed, as plain text. It is never read as markup. |
| R59 | An amount is stored as an exact decimal number with two places. What is shown again is what was typed, to the cent. |

### The screens

| No. | Requirement |
|---|---|
| R60 | Each form matches its approved drawing in its fields, wording and buttons, at 1440 and at 390 pixels, with no sideways scroll. |
| R61 | Each form uses the same top bar and navigation as Home, and the same folded menu on a phone. |
| R62 | The form card is at most 480 pixels wide. Fields are 16 pixels apart, and buttons 12 pixels apart with the filled one first. |
| R63 | Every field, button and link is at least 44 pixels tall. No text is smaller than 12 pixels. |
| R64 | Text reaches a contrast of at least 4.5 to 1, and the edge of a field 3 to 1. The focus outline is visible on every control. |
| R65 | Each screen has one filled button. |
| R66 | Nothing shown is invented. Every name and figure on a screen is one a member typed. |

## 4. Acceptance tests, in words

Each test is written in the Build stage before the code that passes it. Tests use the stand-in for Google, plain test addresses and plain test figures.

| No. | Given | When | Then | Covers |
|---|---|---|---|---|
| T1 | A visitor with no session | They open each form | Both times they are sent to the sign-in screen | R1 |
| T2 | A household with a name and no saving | A member presses "Add a saving" on Home | The step 2 form opens, with its trail, heading, three labels and three help lines | R2, R3, R6 to R10 |
| T3 | The same form | Its fields are read | All three are empty, a "$" sits in front of the amount, and the date field is a date picker | R11, R12, R13 |
| T4 | A household with no name | A member opens the address of step 2, then of step 3 | Both times Home opens, with step 1 as the current step | R4 |
| T5 | A household with a name and no saving | A member opens the address of step 3 | Home opens, with step 2 as the current step | R4 |
| T6 | The step 2 form | A name, an amount and a date are saved | The household has one saving with one balance, and step 3 opens | R14 |
| T7 | The step 2 form, filled in | "Cancel" is pressed | Home shows step 2 as the current step, and no saving exists | R15 |
| T8 | The step 2 form | It is saved with the name empty, then with 61 characters | Each is refused with its own message, and no saving exists | R16, R17 |
| T9 | The step 2 form | It is saved with a name that has spaces around it | The stored name has none at its start or end | R16 |
| T10 | The step 2 form | Amounts are saved as 1250, 1250.5, 1,250.50 and 0 | Each is stored exactly, as 1250.00, 1250.50, 1250.50 and 0.00 | R18, R20, R59 |
| T11 | The step 2 form | It is saved with the amount empty, as letters, as -5 and as 1.999 | Each is refused with "Enter an amount. Use numbers only." | R19, R20 |
| T12 | The step 2 form | It is saved with an amount of 1 billion | It is refused with the message about 1 billion | R20 |
| T13 | The step 2 form | It is saved with no date, then with a date that does not exist | Each is refused with "Enter the date the amount was true." | R21 |
| T14 | The step 2 form | It is saved with a date two days ahead, then with one in 1899 | Each is refused with "Use today or an earlier date." | R22 |
| T15 | The step 2 form | It is saved with today's date, then with tomorrow's | Both are saved | R23 |
| T16 | The step 2 form | It is saved with all three fields wrong | Three messages show, each beside its field, and what was typed is still there | R50 |
| T17 | A refused field | It is read | Its message has words and an icon, its edge is thicker, and the help line is not showing | R51 |
| T18 | The app's database account, acting for a member | It asks to store an empty name, an amount below zero, and a date in the future | The database refuses each | R52 |
| T19 | The step 2 form with page scripts switched off | A saving is saved | The household has that saving | R53 |
| T20 | A request to save a saving that comes from another site | It is sent to the app | It is refused and no saving exists | R53 |
| T21 | A refused save of each form | The address and the cookies are read | Neither holds what was typed | R54 |
| T22 | A household that already has a saving | A save as new is sent to step 2 | No second saving exists, and Home opens | R24 |
| T23 | A household with a saving | A member presses "Change" on step 2 | The form holds the saved name, amount and date, and its button reads "Save" | R25, R27 |
| T24 | A saving with two balances on different dates, then two on one date | The form is opened through "Change" each time | It shows the later date's amount, then the one entered last | R26 |
| T25 | The form opened through "Change" | Only the name is changed and saved | The saving has the new name and still one balance. Home shows | R27, R28, R30 |
| T26 | The form opened through "Change" | The amount is changed and saved | The saving has two balances, and the first is unaltered | R29 |
| T27 | A household with a saving, setup not ended | A member presses "Set a goal" on Home | The step 3 form opens with its trail, heading, four fields, help lines and three buttons in order | R31 to R34, R37 |
| T28 | The step 3 form | Its list of savings is read | It names the household's saving, and no box is ticked | R34, R35 |
| T29 | The step 3 form | A goal is saved with the saving ticked | The goal exists, the saving counts toward it, setup has ended, and Home opens | R38, R45 |
| T30 | The step 3 form | A goal is saved with no saving ticked | The goal exists with no saving, and setup has ended | R35, R38 |
| T31 | The step 3 form, with a name typed | "Skip for now" is pressed | No goal exists, setup has ended, and Home opens | R39, R45 |
| T32 | The step 3 form, filled in | "Cancel" is pressed | No goal exists, setup has not ended, and Home shows step 3 as the current step | R40 |
| T33 | The step 3 form | It is saved with the name empty, the target empty, a target of zero, and no date | Each is refused with its own message | R41, R42, R43, R44 |
| T34 | The step 3 form | It is saved with today's date as the target date | It is refused with "Use a date after today." | R44 |
| T35 | A saving that counts toward a goal, and a second goal | The second goal's form is read, then the database is asked to link the saving to it | The saving cannot be ticked and shows why. The database refuses the link | R36 |
| T36 | A household whose setup has ended, by a save and by a skip | A member opens Home, then the address of each form | Home shows no setup steps. It shows Home once set up, and no page that stands in for it. Each form's address opens Home | R5, R47, R48, R67 |
| T37 | The same two households | The navigation is read | Savings and Goals are links with no label | R49 |
| T38 | A household whose setup ended and whose goal is then removed in the test | A member opens Home | Setup has still ended | R46 |
| T39 | Two members of a household whose setup has ended | Each opens Home | Both see the same Home, with no setup steps | R47 |
| T40 | Two members of one household | One adds the saving and the other sets the goal | Both saves work, and each is recorded under the member who made it | R55, R57 |
| T41 | A household taken through steps 2 and 3, with a rename | The record of changes and the balances are read | Each save has its row, with the person, the time and the values. Each balance names who entered it | R56, R57 |
| T42 | A household that skipped the goal | The record of changes is read | It holds a row for the skip, with the person and the time | R57 |
| T43 | A saving and a goal named with angle brackets | They are saved, then each screen that shows them is opened | Each name shows as typed, and the page holds no element made from it | R58 |
| T44 | A signed-in person | They ask to add a saving or a goal to a household they do not belong to | Nothing is saved and nothing is recorded | Access rules |
| T45 | A member of one household | They ask for another household's savings, balances, goals and links | The database returns nothing | Access rules |
| T46 | The app's database account | It asks to alter a balance, then to remove one | The database refuses both | Access rules |
| T47 | Both forms, the refused step 2, and step 2 on a phone with the menu closed and open | Each is shown at 1440 and at 390 pixels | Each matches its drawing, measures as R62 and R63 say, and does not scroll sideways | R60, R61, R62, R63 |
| T48 | Both forms | Every color pair is measured, every control is reached with Tab, and the filled buttons are counted | Each pair meets its figure, each control shows a focus outline, and each screen has one filled button | R64, R65 |
| T49 | Both forms, for a household made in the test | Their page source is read | The only names and figures in it are the ones the test gave | R66 |

## 5. Access rules

| Who | May | May not |
|---|---|---|
| A visitor with no session | Open the sign-in screen | Open either form |
| A member of a household | Add its first saving, change it, set or skip its first goal | See or change any other household's savings or goals |
| The administrator | What the sign-in specification allows | See or change a household's savings or goals, unless they are a member of it |

- Each of the four new tables carries its household on every row. The database returns and changes only rows of a household the person belongs to.
- The app's database account cannot write to these tables directly. It asks the database to make each save for the signed-in person, as it does for a household's name.
- No account the app uses can alter or remove a balance. A balance is only ever added.
- The database refuses a second goal for one saving, whatever the app sends.
- Ending setup is one of those saves. The app cannot set or clear the date on its own.

## 6. Data model

| Table | Use here | Change |
|---|---|---|
| `households` | Holds the date setup ended | One column is added: `setup_ended_at`, empty until setup ends |
| `savings` | One row for the first saving | New. One of the nine tables on the Database record |
| `saving_balances` | One row for each amount the saving has had | New |
| `goals` | One row for the first goal, when it is not skipped | New |
| `goal_savings` | One row for each saving that counts toward the goal | New |
| `change_log` | One row for each save listed in R57 | It now also accepts a saving, a goal and the end of setup as the thing changed |

The four new tables as specified:

| Table | Columns | Rules |
|---|---|---|
| `savings` | `id`, `household_id`, `name`, `closed_at` | The name has 1 to 60 characters. `closed_at` is empty here and is used by a later page |
| `saving_balances` | `id`, `saving_id`, `household_id`, `amount`, `true_on`, `entered_by`, `entered_at` | The amount is an exact decimal from 0 to 999,999,999.99. The date is not in the future |
| `goals` | `id`, `household_id`, `name`, `target_amount`, `target_date` | The name has 1 to 60 characters. The target is above 0 and under 1 billion |
| `goal_savings` | `goal_id`, `saving_id`, `household_id` | A saving appears once at most. The goal and the saving belong to the same household |

Four points:

- Whether step 2 is finished is still worked out from a saving existing. Whether setup has ended is read from `setup_ended_at`.
- A saving and its first balance are saved together. So are a goal and its links, with the end of setup. Each happens in full or not at all.
- A target date in the past is refused by the app and not by the table. A goal's date passes as time goes on, and the row must stay valid.
- The tables and the column are made by a third versioned script. The first two are not edited.

This also settles a point the Home build left open. Home asked whether the savings table exists before it looked for a saving. Once the third script runs, the table always exists.

## 7. Settings

This feature adds no setting. It uses the six the sign-in specification lists.

## 8. Outside this specification

- The five forms used after setup: add a saving, update the balance, edit the saving, add a goal and edit the goal. They are specified with Home once set up.
- Home once set up itself. It gets its own specification, and R48 says these forms are built together with it.
- The Savings, Goals and Settings pages. Each gets its own design record.
- Removing or closing a saving or a goal.
- A currency other than United States dollars.
- A screen that shows the record of changes.
- Exporting and deleting a household's records.

## 9. Steps to finish Specification

| Step | State |
|---|---|
| Requirements written | Done December 22, 2026, in part 3 |
| Acceptance tests described in words | Done December 22, 2026, in part 4 |
| Access rules written | Done December 22, 2026, in part 5 |
| Data model written | Done December 22, 2026, in part 6 |
| Owner approves the specification | Done December 26, 2026 |

## 10. Questions for the owner

Each had options and a suggestion. The owner answered all five on December 26, 2026, and the answers are in the last column.

Q43 took the second option. R48, test T36 and part 8 are rewritten to it. The other four took the suggested answer, which the page already followed.

| No. | Question | Options | Suggested | Answer |
|---|---|---|---|---|
| Q42 | A goal can be skipped. How is the end of setup remembered? | a. One date on the household, set by "Save and finish" or "Skip for now" and never cleared. b. A separate record of the skip, with the end of setup worked out from a goal or a skip existing. | a. It is one fact in one place. Removing a goal later cannot restart setup | a |
| Q43 | Step 3 opens Home once set up, which is not built yet. What shows until it is? | a. A short page on Home: "Setup is complete. This page is not built yet." Nothing is released until Home once set up exists. b. Wait, and build these forms with Home once set up. | a. It is the same answer as Q39, and the forms can be tried sooner | b |
| Q44 | What may be changed through "Change" on step 2? | a. The name, the amount and the date. A new amount or date adds a balance and keeps the earlier one. b. The name only. The amount waits for "Update balance" on Home once set up. | a. The design record says the step opens with its saved values, and a mistyped figure can be put right at once | a |
| Q45 | Are these limits right? A name of at most 60 characters. An amount from 0 to under 1 billion. A saving's date of today or earlier. A target above 0, with a date after today. | a. Yes, as listed. b. Name the limit to change. | a. They match the household name, and each can be loosened later without reshaping a table | a |
| Q46 | May an amount be typed with commas, as on a statement? | a. Yes. "1,250.50" is accepted and stored as 1250.50. b. No. Digits and a point only. | a. People copy the figure from a statement, and the drawn message still fits | a |

Five requirements follow answers from the first-visit Home build. The owner kept each of them on December 23, 2026.

| Requirement | Answer it follows |
|---|---|
| R63 | Every button and link is 44 pixels tall, where the drawing gives 32 and 40 |
| R61 | On a phone, the household name sits in the open menu |
| R51 | A message takes the help line's place |
| R30 and R57 | Every save of a name is recorded, even an unchanged one. An unchanged amount adds no balance, because a balance is a figure and not a save |
| R49 | Savings and Goals in the navigation open a short page until their own pages are built |

## 11. How it got here

1. Written on December 22, 2026, from the design record the owner approved on December 21, 2026. It has 67 requirements and 49 tests.
2. The owner answered Q42 to Q46 on December 26, 2026. Q43 took the second option, so no page stands in for Home once set up, and these forms are built together with it.
3. The owner approved it on December 26, 2026.
