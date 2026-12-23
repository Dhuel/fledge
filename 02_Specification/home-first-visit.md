# Home on a first visit: specification

| | |
|---|---|
| Feature | Home on a first visit, with naming the household |
| Design record | [2. Home on a first visit](../01_Design/screens/2-home-first-visit.html), approved December 22, 2026 |
| State | Approved by the owner on December 22, 2026 |
| Sprint | 001, Data and sign-in |

This page says what the first-visit Home and the form behind its first step do. It also says how they are tested, who may do what, and what is stored. The owner approved it on December 22, 2026, so the Build stage may begin.

## 1. What was already decided

| Decision | Where it is recorded |
|---|---|
| Home on a first visit shows a title, the Set up heading with a "?", and three numbered steps. | Home on a first visit design record |
| There is no count of steps and no tag on the current step. | Decisions ledger, December 22, 2026 |
| The current step has a thicker outline and the only filled button. | Home on a first visit design record |
| A finished step shows Done with a tick, and a Change button. | Home on a first visit design record |
| All explanation sits behind the "?". | Decisions ledger, December 22, 2026 |
| Nothing is typed on Home. Each step opens its own form, which has its own Save button. | Decisions ledger, December 22, 2026 |
| The household name shows in the top bar once step 1 is saved. | Home on a first visit design record |
| Savings is switched on by step 2 and Goals by step 3. | Home on a first visit design record |
| The first person in a household names it. A person who joins later is not asked to. | Home on a first visit design record |
| Every member of a household can change it, and each change is recorded. | Sprint 001 plan |
| Every household uses United States dollars for now. No currency choice is shown. | Database design record |
| Home and step 1 are built first. A link to a page not built yet opens a short page that leads back to Home. Nothing is released until the forms exist. | Decisions ledger, December 22, 2026 |
| A household name is at most 60 characters. | Decisions ledger, December 22, 2026 |
| Saving a changed name returns to Home, and its button reads "Save". | Decisions ledger, December 22, 2026 |
| Nothing shown is invented, and there is no sample household. | Decisions ledger, December 21, 2026 |

## 2. What this page covers

It covers two screens:

- Home, in the three states a person sees before setup ends.
- The form behind step 1, "Name your household".

It does not cover the forms behind steps 2 and 3. They are drawn on [Entering your information](../01_Design/screens/3-information-entry.html) and get their own specification. R48 says what their buttons do until then.

## 3. Requirements

Each requirement has a number, so a test and a line of code can point back to it.

### Which Home a person sees

| No. | Requirement |
|---|---|
| R1 | Home needs a session. A visitor without one is sent to the sign-in screen, as sign-in already does. |
| R2 | A signed-in person whose household has not finished setup sees the first-visit Home. |
| R3 | Step 1 is finished when the household has a name. Step 2 is finished when the household has a saving. Step 3 is defined with its form. |
| R4 | The current step is the first one that is not finished. Exactly one step is current. |
| R5 | A person who joins a household that already has a name sees step 1 as finished. They are not asked for a name. |
| R6 | When setup has ended, Home shows Home once set up instead. That screen has its own specification. |

### What Home shows

| No. | Requirement |
|---|---|
| R7 | Home shows the title "Home", the heading "Set up" with a "?" button, and three steps. |
| R8 | The steps read "1. Name your household", "2. Add your first saving" and "3. Set your first goal", in that order. |
| R9 | A step that is not finished has a button: "Name your household", "Add a saving" or "Set a goal". |
| R10 | The current step has a thicker purple outline and the only filled button on the screen. Assistive technology reads it as the current step. |
| R11 | A finished step shows the word "Done" with a tick, and a "Change" button in place of its first button. |
| R12 | Home shows no count of steps and no tag on any step. |
| R13 | Home has no field to type in. Every value is entered on a step's own form. |
| R14 | The top bar shows the person's name from Google and "Sign out". It shows the household name once the household has one. |
| R15 | The space under the steps stays empty. Nothing is added to fill it. |

### The "?" note

| No. | Requirement |
|---|---|
| R16 | The "?" opens a note that reads: "Each step switches on a page: step 2 Savings, step 3 Goals. A saved step can be changed." |
| R17 | The note opens on a tap or click, on Enter or Space when the "?" has focus, and on hover. |
| R18 | The note has a "Close" button. The Escape key closes it too, and focus returns to the "?". |
| R19 | The note floats over the page. Opening or closing it moves nothing else. |

### The navigation

| No. | Requirement |
|---|---|
| R20 | The navigation lists Home, Savings, Goals and Settings, grouped as drawn. Home is marked as the page in view. |
| R21 | Savings carries the label "Set up" and is not a link until step 2 is finished. Then the label goes and it becomes a link. |
| R22 | Goals carries the label "Set up" and is not a link until step 3 is finished. |
| R23 | At 390 pixels the navigation is folded behind a menu button. Opened, it shows the same items and "Sign out". |
| R24 | "Sign out" ends the session and returns to the sign-in screen, as sign-in already does. |
| R48 | Until its page is built, a link to step 2, step 3 or Settings opens a short page. It says the page is not built yet and leads back to Home. |

### Naming the household

| No. | Requirement |
|---|---|
| R25 | "Name your household" on Home opens the form for step 1. So does the same button on the welcome screen. |
| R26 | The form shows the trail "Home / Set up / Step 1 of 3" and the heading "Name your household". |
| R27 | It has one field, labeled "Household name". The label stays visible above the field. |
| R28 | Under the field is the line: "The name everyone in the household will see. It can be changed later in Settings." |
| R29 | The field is empty on a first visit. Opened through "Change", it holds the saved name. |
| R30 | On a first naming, "Save and continue" saves the name and opens step 2. |
| R47 | Opened through "Change", the button reads "Save". It saves the name and returns to Home. |
| R31 | "Cancel" returns to Home and saves nothing. A name saved earlier stays as it was. |
| R32 | Spaces at the start and the end of the name are removed before it is saved. Spaces inside it are kept. |
| R33 | A name left empty, or made only of spaces, is not saved. The message "Enter a name for your household." shows beside the field. |
| R34 | A name longer than 60 characters is not saved. The message "Use 60 characters or fewer." shows beside the field. |
| R35 | With a message showing, the person stays on the form and what they typed is still in the field. |
| R36 | A message is written in words, with an icon and a thicker edge on the field. Color is never the only signal. |
| R37 | The name is checked on the server and again by the database. A check in the browser is never the only one. |
| R38 | The form saves without page scripts, and a request from another site is refused. |
| R39 | Every member of the household may change the name. The newest save is the one kept. |
| R40 | Each save of a name is recorded: who saved it, when, the name before and the name after. |
| R41 | The name is shown exactly as typed, as plain text. It is never read as markup. |

### The screens

| No. | Requirement |
|---|---|
| R42 | Home matches its approved drawings at 1440 and 390 pixels, in each state drawn, with no sideways scroll. |
| R43 | The form matches its drawing in its fields, wording and buttons. It uses the same top bar and navigation as Home. |
| R44 | Every button and link is at least 44 pixels tall. No text is smaller than 12 pixels. |
| R45 | Text reaches a contrast of at least 4.5 to 1. The focus outline is visible on every button, link and field. |
| R46 | Nothing shown is invented. A name on a screen is the one Google gave or the one a member typed. |

Two notes on R43:

- The form's drawing shows the navigation in the earlier style. It is redrawn in the Mockups item of this sprint, and the build follows Home.
- The form has no approved drawing at 390 pixels on this record. The phone layout drawn on Entering your information is the one followed.

## 4. Acceptance tests, in words

Each test is written in the Build stage before the code that passes it. Tests use the stand-in for Google and plain test addresses, as the sign-in tests do.

| No. | Given | When | Then | Covers |
|---|---|---|---|---|
| T1 | A visitor with no session | They open Home, then the step 1 form | Both times they are sent to the sign-in screen | R1 |
| T2 | A signed-in person in a household with no name | They open Home | The title, the Set up heading, the "?" and three steps show. Step 1 is the current step | R2, R4, R7, R8 |
| T3 | The same Home | Its steps are read | Each has its button, one button is filled, and only step 1 is marked as current | R9, R10 |
| T4 | A household with a name and no saving | A member opens Home | Step 1 shows Done and Change. Step 2 is the current step, with the only filled button | R3, R4, R11 |
| T5 | A household with a name and a saving, with setup not ended | A member opens Home | Steps 1 and 2 show Done and Change. Step 3 is the current step | R3, R4, R11 |
| T6 | A person invited to a household that already has a name | They sign in and open Home | Step 1 shows Done, and no screen asks them for a name | R5 |
| T7 | Home in each of the three states | Its text is read | It holds no count of steps, no tag on a step, and no field to type in | R12, R13 |
| T8 | A household with no name, then the same household named | A member opens Home each time | The top bar shows the person's name and Sign out. The household name shows only the second time | R14 |
| T9 | Home | The "?" is pressed, then Close | The note shows its two sentences, then is gone. Nothing else on the page moved | R16, R19 |
| T10 | Home, using the keyboard only | The "?" is reached with Tab, opened with Enter, closed with Escape, then opened with Space | The note opens and closes each time, and focus is back on the "?" after Escape | R17, R18 |
| T11 | Home | The pointer rests on the "?" | The note shows | R17 |
| T12 | A household with no saving | A member reads the navigation | Savings and Goals carry "Set up" and are not links. Home is marked as the page in view | R20, R21, R22 |
| T13 | A household with a saving and no goal | A member reads the navigation | Savings is a link with no label. Goals still carries "Set up" and is not a link | R21, R22 |
| T14 | Home at 390 pixels | The menu button is pressed | The same navigation items and Sign out show | R23 |
| T15 | A signed-in person on Home | They choose Sign out, then open Home | They are sent to the sign-in screen | R24 |
| T16 | Home with step 1 current, and the welcome screen for a household with no name | "Name your household" is pressed on each | The step 1 form opens, with its trail, heading, label and help line. The field is empty | R25, R26, R27, R28, R29 |
| T17 | The step 1 form | A name is typed and "Save and continue" is pressed | The household has that name, step 2 opens, and Home then shows step 1 as Done | R30, R3 |
| T18 | The step 1 form with a name typed | "Cancel" is pressed | Home shows, the household still has no name, and nothing is recorded | R31 |
| T19 | A household with a saved name | A member presses "Change" on step 1, then "Cancel" | The form opens holding the saved name. After Cancel the name is unchanged | R29, R31 |
| T20 | The step 1 form | A name with spaces before, after and inside it is saved | The stored name has no spaces at its start or end, and keeps those inside | R32 |
| T21 | The step 1 form | It is saved empty, then with spaces only | Nothing is saved. The message to enter a name shows beside the field, in words with an icon | R33, R36 |
| T22 | The step 1 form | A name of 61 characters is saved, then one of 60 | The first is refused with the message about 60 characters, and the typed text is still there. The second is saved | R34, R35 |
| T23 | The app's database account, acting for a member | It asks the database to store an empty name, then one of 61 characters | The database refuses both | R37 |
| T24 | The step 1 form with page scripts switched off | A name is saved | The household has that name | R38 |
| T25 | A request to save a name that comes from another site | It is sent to the app | It is refused and no name is saved | R38 |
| T26 | Two members of one household | Each saves a different name, one after the other | The household has the second name, and the record holds both saves | R39, R40 |
| T27 | A household named once, then renamed | The record of changes is read | It holds two rows. Each has the person, the time, the name before and the name after | R40 |
| T28 | A name typed as markup, with angle brackets | It is saved, then Home and the form are opened | The name shows as typed, and the page holds no element made from it | R41 |
| T29 | A signed-in person | They ask to name a household they do not belong to | Nothing is saved and nothing is recorded | Access rules |
| T30 | A member of one household | They ask for another household's record of changes | The database returns nothing | Access rules |
| T31 | Home in its three states, the open note, and the form | Each is shown at 1440 and at 390 pixels | Each matches its drawing and does not scroll sideways | R42, R43, R44 |
| T32 | Home and the form | Every color pair is measured, and every control is reached with Tab | Each pair reaches 4.5 to 1, and each control shows a focus outline | R45 |
| T33 | Home and the form, for a person and a household made in the test | Their page source is read | The only names in it are the ones the test gave | R46 |
| T34 | A household with a saved name | A member presses "Change", types a new name and presses "Save" | The household has the new name and Home shows | R47 |
| T35 | Home, before the pages behind step 2, step 3 and Settings are built | Each of those links is followed | A short page says it is not built yet, and its link returns to Home | R48 |

Two requirements have no test of their own. R6 is tested with Home once set up. R15 is checked by eye with R42 in T31.

## 5. Access rules

| Who | May | May not |
|---|---|---|
| A visitor with no session | Open the sign-in screen | Open Home or the form |
| A member of a household | See its first-visit Home, name it, and change the name | See or name any other household |
| A person who belongs to no household | Sign in only if invited, which gives them one | Reach Home without a household |
| The administrator | What the sign-in specification allows | Name or rename a household through the app, unless they are a member of it |

- The database refuses a change to a household by a person who does not belong to it. The app's check sits on top of that, not in place of it.
- The app's database account cannot change a household row directly. It can only ask the database to set the name for the signed-in person.
- The record of changes can be read by members of that household only. The app's account cannot alter or remove a row in it.
- No screen shows the record of changes yet. It is kept so a later screen can show who changed what.

## 6. Data model

| Table | Use here | Change |
|---|---|---|
| `households` | The name is read on Home and set by step 1 | A rule is added: the name is at most 60 characters |
| `household_members` | Decides whose household a person sees | None |
| `savings` | Home asks whether the household has a saving, to mark step 2 | None here. It is made by the next versioned script that needs it |
| `change_log` | One row for each save of a name | New. It is one of the nine tables on the Database record |

`change_log` as specified:

| Column | Holds |
|---|---|
| `id` | The row's identifier, made by the database |
| `household_id` | The household the change belongs to |
| `person_id` | The member who made the change |
| `changed_at` | When it was made |
| `item` | What was changed. Here: the household |
| `field` | Which value. Here: the name |
| `before` | The value before. Empty the first time a household is named |
| `after` | The value after |

Three points:

- Which steps are finished is not stored. It is worked out from whether a name and a saving exist, as the design record states.
- The name is saved and its change recorded in one step. Either both happen or neither does.
- The table and the new rule are made by a second versioned script. The first one is not edited.

One point is left for the next specification. A goal can be skipped, so "setup has ended" cannot be worked out from a goal existing. Entering your information decides how a skipped goal is remembered.

## 7. Settings

This feature adds no setting. It uses the six the sign-in specification lists.

## 8. Outside this specification

- The forms behind steps 2 and 3, and what ends setup. They belong to Entering your information.
- Home once set up, which replaces this screen when setup ends.
- The Savings, Goals and Settings pages. Each gets its own design record before it is built.
- Changing the household name from Settings. The help line promises it, and it arrives with the Settings page.
- A screen that shows the record of changes.
- A drawing at tablet width. It is part of the Mockups item.
- Exporting and deleting a household's records.

## 9. Steps to finish Specification

| Step | State |
|---|---|
| Requirements written | Done December 22, 2026, in part 3 |
| Acceptance tests described in words | Done December 22, 2026, in part 4 |
| Access rules written | Done December 22, 2026, in part 5 |
| Data model written | Done December 22, 2026, in part 6 |
| Owner approves the specification | Done December 22, 2026 |

## 10. How it got here

1. Written on December 22, 2026, from the simpler Home the owner approved that day. It has 48 requirements and 35 tests.
2. The owner approved it the same day and answered its three questions.
3. Built on December 22, 2026. The build met eight points this page left open, listed in part 6 of [its build record](../03_Build/home-first-visit.md). The owner kept each working answer on December 23, 2026.

Options considered, with the one chosen:

| No. | Question | Options | Chosen |
|---|---|---|---|
| Q39 | Step 2, step 3 and Settings lead to pages that are not specified yet. What does the build do with them? | a. Build Home and step 1 now. Until each page is built, its link opens a short page that says so and leads back to Home. Nothing is released until the forms exist. b. Wait, and build Home with all three forms together. | a |
| Q40 | How long may a household name be? | a. 60 characters. b. 100 characters. | a |
| Q41 | After a member changes a saved name through "Change", where does saving lead? | a. Back to Home, with the button reading "Save". b. To step 2, as on a first naming. | a |
