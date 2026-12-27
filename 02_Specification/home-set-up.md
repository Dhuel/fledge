# Home once set up: specification

| | |
|---|---|
| Feature | Home once set up, with the five forms used after setup |
| Design record | [4. Home once set up](../01_Design/screens/4-home-set-up.html), approved December 21, 2026 |
| State | Draft, written December 26, 2026. The owner answered its six questions the same day. Waiting for the owner's approval |
| Sprint | 001, Data and sign-in |

This page says what Home shows once setup has ended, and what the five forms reached from it do. It also says how they are tested, who may do what, and what is stored. Nothing is built from it until the owner approves it.

## 1. What was already decided

| Decision | Where it is recorded |
|---|---|
| Setup ends on Home once set up. It is what a person sees the moment setup ends, and on every visit after. | Home once set up design record |
| The approval covers the first state: one saving and one goal, or no goal yet. | Home once set up design record |
| One line confirms that setup is complete, and the person can dismiss it. | Home once set up design record, Q21 |
| Three tiles lead: the total saved, what the goals still need, and when a balance was last updated. | Home once set up design record |
| Savings come before goals. The one filled button is "Add a saving". | Home once set up design record, Q22 |
| Every button on Home opens a form that is drawn. Each form returns to Home. | Home once set up design record |
| The five forms are the setup forms with their own wording. Their buttons say "Save". | Entering your information design record |
| A new saving picks its goal on its own form. An existing saving is moved with "Edit saving". | Entering your information design record |
| Setup has ended when the household holds the date it ended. Home then shows this screen to every member. | Entering your information specification, R45 to R47 |
| No page stands in for Home once set up. The step 2 and step 3 forms are built together with it. | Entering your information specification, R48, and the decisions ledger, December 26, 2026 |
| A balance is never overwritten. Each new amount adds a row, and earlier rows are kept. | Database design record |
| The current amount of a saving is its latest balance by the date it was true. | Database design record |
| A saving counts toward one goal at most. | Database design record, Q9 |
| Total saved and progress toward a goal are calculated when shown. Neither is stored. | Database design record |
| Amounts are exact decimals in United States dollars, and may be typed with commas. | Decisions ledger, December 26, 2026 |
| A name has at most 60 characters. An amount is from 0 to under 1 billion. A saving's date is today or earlier. | Decisions ledger, December 26, 2026 |
| A target is above 0, with a date after today. | Decisions ledger, December 26, 2026 |
| Every member of a household can change it, and each change is recorded. | Sprint 001 plan |
| No screen is a dead end. | Decisions ledger, December 21, 2026 |
| Nothing shown is invented, and there is no sample household. | Decisions ledger, December 21, 2026 |
| Removing a saving or a goal waits for the Savings, Goals and Settings pages. | Decisions ledger, December 21, 2026 |
| Home with everything entered is parked until after the first build. | Sprint 001 plan, December 22, 2026 |

## 2. What this page covers

It covers six screens:

- Home once set up, with a goal, with no goal yet, and on a later visit.
- The form "Add a saving".
- The form "Update the balance".
- The form "Edit the saving".
- The form "Add a goal".
- The form "Edit the goal".

The five forms are drawn on [Entering your information](../01_Design/screens/3-information-entry.html). The [specification of that feature](information-entry.md) left them to this page.

It finishes two earlier requirements. R6 of the [first-visit Home specification](home-first-visit.md) says this screen takes Home's place when setup ends. R47 and R48 of the entry specification say the same, and that no page stands in for it. Tests T2 and T3 here cover them.

It does not cover Home with everything entered. That record is parked and not approved. The approved drawing shows one saving and one goal, and the forms here can add more. Part 10 holds the owner's answers on what Home does then.

## 3. Requirements

Each requirement has a number, so a test and a line of code can point back to it. The numbers are this page's own. "The entry specification" means [Entering your information](information-entry.md).

### Which Home a person sees

| No. | Requirement |
|---|---|
| R1 | Home needs a session. A visitor without one is sent to the sign-in screen. |
| R2 | Once setup has ended, Home shows Home once set up. Every member of the household sees it, on every visit. |
| R3 | It shows no setup steps, and no page stands in for it. |
| R4 | Home has no field to type in. Every value is entered on a form. |

### What Home shows

| No. | Requirement |
|---|---|
| R5 | Home shows the title "Home", with the household name under it. |
| R6 | The top bar shows the household name, the person's name from Google and "Sign out". |
| R7 | Under the title come four parts, in this order: the confirming line while it shows, three tiles, Savings and Goals. |
| R8 | The screen has one filled button, "Add a saving". Every other button is outlined. |

### The confirming line

| No. | Requirement |
|---|---|
| R9 | When the household has a goal, the line reads: "Setup is complete. Savings and Goals are switched on." |
| R10 | When it has no goal, the line reads: "Setup is complete. Savings is switched on. Add a goal when you are ready." |
| R11 | The line has a tick in front of its words, and a "Dismiss" button. |
| R12 | "Dismiss" opens the same Home without the line. It works without page scripts. |
| R13 | The line is dismissed for one member at a time. Each member sees it on every visit until they dismiss it. |
| R14 | A dismissed line does not come back for that member, on any device. |

### The tiles

| No. | Requirement |
|---|---|
| R15 | Three tiles show, in this order: "Total saved", "Still needed for goals" and "Last updated". A tile is not a button or a link. |
| R16 | The current amount of a saving is its balance with the latest date. Between two with the same date, it is the one entered last. |
| R17 | "Total saved" shows the current amounts of all savings, added together. Under it is "across 1 saving", or "across 2 savings" with the true count. |
| R18 | "Still needed for goals" shows what each goal still needs, added together. Under it is "across 1 goal", or "across 2 goals" with the true count. |
| R19 | With no goal, that tile shows "No goal yet". Under it is "Add one to see what it needs." |
| R20 | "Last updated" shows the latest date among the current amounts. Under it is "by" and the name of the member who entered that balance. |
| R21 | Between two current amounts with the same date, "Last updated" names the member who entered the later one. |

### The Savings part

| No. | Requirement |
|---|---|
| R22 | The Savings part has the heading "Savings" and the button "Add a saving". |
| R23 | Every saving of the household has a row. The rows are in the order the savings were added, oldest first. |
| R24 | A row shows the saving's name, its current amount, and one line under them. |
| R25 | The line starts "Updated", then the date the current amount was true. Then come "by" and the name of the member who entered it. |
| R26 | The line ends "Counts toward" and the goal's name. For a saving that counts toward no goal, it ends "Counts toward no goal yet." |
| R27 | A member's name is the one Google gave, as in the top bar. |
| R28 | Each row has two buttons: "Update balance" and "Edit saving". |

### The Goals part

| No. | Requirement |
|---|---|
| R29 | The Goals part has the heading "Goals" and the button "Add a goal". |
| R30 | Every goal of the household has a row. The rows are in the order the goals were added, oldest first. |
| R31 | A row shows the goal's name, a progress bar, one sentence, and the button "Edit goal". |
| R32 | The sentence gives the amount saved, the target, the target date and the amount still needed. It uses the drawn words: "saved of", "by" and "still needed". |
| R33 | The amount saved is the current amounts of the savings that count toward the goal, added together. With no such saving, it is zero. |
| R34 | The amount still needed is the target less the amount saved. It is never below zero. |
| R35 | The bar is filled by the share of the target that is saved, and is full at most. Assistive technology is given the same share in words. |
| R36 | The bar's fill is the green of the confirming line. Its track has a solid edge, in the color of a field's edge. |
| R37 | A goal that is reached, or whose date has passed, shows the same row. No tag and no other wording is added. |
| R38 | With no goal, the Goals part reads: "No goal yet. A goal has a name, a target amount and a date, and your savings can count toward it." It shows no row and no bar. |

### Figures on Home

| No. | Requirement |
|---|---|
| R39 | An amount is written with "$" in front, commas between thousands, and two places after the point. |
| R40 | A date is written as a short month, the day and the year, such as "Jan 5, 2027". |
| R41 | Every total, share and count is calculated when Home is shown. None is stored, and each sum is exact to the cent. |
| R42 | Nothing shown is invented. Every name and figure on Home was typed by a member, given by Google, or calculated from those. |

### Where each button leads

| No. | Requirement |
|---|---|
| R43 | "Add a saving" opens the form "Add a saving". "Add a goal" opens the form "Add a goal". |
| R44 | "Update balance" opens the balance form for that row's saving. "Edit saving" opens that saving's form with its saved values. |
| R45 | "Edit goal" opens that goal's form with its saved values. |
| R46 | Each of the five forms has its own address. Each returns to Home when it is saved or canceled. |
| R47 | A row's buttons are read aloud with the name of its saving or goal. Two rows never read the same. |
| R48 | The navigation lists Home, Savings, Goals and Settings, with Home marked as the page in view. All four are links with no label. |
| R49 | Until its own page is built, Savings, Goals or Settings opens the short page that leads back to Home. |
| R50 | "Sign out" ends the session and opens the sign-in screen. On a phone it sits in the open menu. |

### Reaching the forms

| No. | Requirement |
|---|---|
| R51 | Each form needs a session. A visitor without one is sent to the sign-in screen. |
| R52 | Before setup has ended, the address of each form sends the person to Home, where the current step is marked. |
| R53 | An address that names a saving or a goal the household does not have opens the page-not-found screen. It tells nothing about another household. |
| R54 | On every form, "Cancel" returns to Home and saves nothing. |

### Add a saving

| No. | Requirement |
|---|---|
| R55 | The form shows the trail "Home / Savings / Add a saving" and the heading "Add a saving". |
| R56 | It has the three fields of step 2, with the same labels, help lines and "$". It has a fourth field, "Counts toward". |
| R57 | "Counts toward" is a list to pick from. It holds "No goal yet" and each goal of the household by name, in the order Home uses. |
| R58 | Under it is the line: "Pick one goal, or No goal yet. A saving counts toward one goal at most." |
| R59 | On opening, the three typed fields are empty and "Counts toward" is set to "No goal yet". |
| R60 | The name, the amount and the date follow R16 to R23 of the entry specification, with the same messages. |
| R61 | "Save saving" saves the saving, its first balance and its goal in one step. It opens Home, where the new saving is listed. |
| R62 | A household may have many savings, and two of them may share a name. |

### Update the balance

| No. | Requirement |
|---|---|
| R63 | The form shows the trail "Home / Savings /" with the saving's name, and the heading "Update the balance". |
| R64 | It has two fields: "Amount", with a fixed "$", and "Date the amount was true". Both are empty on opening. |
| R65 | The help lines read: "The balance as it stands now. The earlier amount is kept." and "Today, unless you are reading it from an older statement." |
| R66 | The amount and the date follow R18 to R23 of the entry specification, with the same messages. |
| R67 | "Save balance" adds a balance to the saving and opens Home. No earlier balance is altered or removed. |
| R68 | A save with the amount and the date of the current amount adds no balance. Home opens. |
| R69 | A balance dated before the current amount is kept with the others. Home still shows the current amount, as R16 says. |

### Edit the saving

| No. | Requirement |
|---|---|
| R70 | The form shows the trail "Home / Savings /" with the saving's saved name, and the heading "Edit the saving". |
| R71 | It has two fields. "Name of the saving" holds the saved name. "Counts toward" is set to the saving's goal, or to "No goal yet". |
| R72 | The help lines read: "What you call it. Changing the name keeps every earlier amount." and "Pick one goal, or No goal yet. Moving a saving changes both goals at once." |
| R73 | The form has no amount and no date. Those are changed with "Update balance". |
| R74 | The name follows R16 and R17 of the entry specification, with the same messages. |
| R75 | "Save changes" renames the saving, keeps every balance, and opens Home. |
| R76 | Picking another goal moves the saving in one step: off the first goal and onto the second. Picking "No goal yet" takes it off its goal. |

### Add a goal

| No. | Requirement |
|---|---|
| R77 | The form shows the trail "Home / Goals / Add a goal" and the heading "Add a goal". |
| R78 | It has the four fields of step 3, with the same labels, help lines and "$". The typed fields are empty, and no box is ticked. |
| R79 | The last field lists each saving by name, in the order Home uses, with a box to tick. Under it is: "A saving counts toward one goal at most." |
| R80 | A saving that counts toward another goal cannot be ticked. It shows "Already counts toward another goal". |
| R81 | The name, the target amount and the target date follow R41 to R44 of the entry specification, with the same messages. |
| R82 | The form has two buttons: "Save goal" and "Cancel". It has no "Skip for now". |
| R83 | "Save goal" saves the goal and its ticked savings in one step, and opens Home. A goal may be saved with no saving ticked. |

### Edit the goal

| No. | Requirement |
|---|---|
| R84 | The form shows the trail "Home / Goals /" with the goal's saved name, and the heading "Edit the goal". |
| R85 | Its four fields hold the saved name, target amount and target date. The savings that count toward this goal are ticked. |
| R86 | "Save changes" saves the name, the target and the date. Each ticked saving counts toward the goal, and each one not ticked no longer does. Home opens. |
| R87 | The checks are those of "Add a goal", with one difference. A saved target date that has passed is accepted while it is unchanged. |
| R88 | A ticked saving may have come to count toward another goal in the meantime. Then nothing is saved, and the form shows again with that saving marked as R80 says. |

### Every save

| No. | Requirement |
|---|---|
| R89 | Every problem on a form shows at once, each beside its own field, as R50 and R51 of the entry specification say. What was typed is still there. |
| R90 | Each value is checked on the server and again by the database. A check in the browser is never the only one. |
| R91 | Each form, and "Dismiss", saves without page scripts. A request from another site is refused. |
| R92 | What a person typed is never put in a web address or a cookie. |
| R93 | Every member of the household may use these forms. When two members save the same thing, the newest save is kept. |
| R94 | Each balance carries who entered it and when. |
| R95 | These saves are recorded, with who, when, and the values before and after: a new saving, each save of a name, a new goal, a changed target or date, and a saving put on a goal or taken off one. |
| R96 | Dismissing the line is not a change to the household. It is not written in the record of changes. |
| R97 | A name is shown exactly as typed, as plain text. It is never read as markup. |
| R98 | An amount is stored as an exact decimal number with two places. |

### The screens

| No. | Requirement |
|---|---|
| R99 | Home matches its approved drawings at 1440 and at 390 pixels, in each state drawn, with no sideways scroll. |
| R100 | The content is at most 720 pixels wide. The tiles sit three in a row on a wide screen and two on a phone, 12 pixels apart. |
| R101 | A row is at least 44 pixels tall. Its buttons sit at the right, or under the text on a phone. |
| R102 | A name or a figure too long for its place wraps onto the next line. It is never cut off, and it never makes the page scroll sideways. |
| R103 | Each form matches its drawing in its fields, wording and buttons. It follows R61 and R62 of the entry specification for its frame and its measurements. |
| R104 | Every field, button and link is at least 44 pixels tall. No text is smaller than 12 pixels. |
| R105 | Text reaches a contrast of at least 4.5 to 1. The edge of a field, the bar's fill and the bar's edge reach 3 to 1. The focus outline is visible on every control. |
| R106 | Each form has one filled button, which is its save button and comes first. |

Three notes on R99 and R103:

- The drawings of Home and of the five forms show the navigation in the earlier style, without its groups. The build follows the navigation Home has now.
- The five forms have no drawing at 390 pixels. The phone layout drawn for step 2 is the one followed.
- The progress bar is drawn empty with a dashed edge, because no figure is invented. R35 and R36 say what the built bar shows.

## 4. Acceptance tests, in words

Each test is written in the Build stage before the code that passes it. Tests use the stand-in for Google, plain test addresses, plain test names such as "Test Saving", and plain test figures.

| No. | Given | When | Then | Covers |
|---|---|---|---|---|
| T1 | A visitor with no session | They open Home, then each of the five forms | Each time they are sent to the sign-in screen | R1, R51 |
| T2 | A household whose setup ended by a save, and one by a skip | A member of each opens Home | Home shows no setup steps and no page that stands in. It shows the title, the household name under it, and the top bar | R2, R3, R5, R6 |
| T3 | Two members of a household whose setup has ended | Each opens Home, twice | Both see Home once set up each time, with the same figures | R2 |
| T4 | Home with a goal, with no goal, and with the line dismissed | Its page is read | It holds no field to type in | R4 |
| T5 | Home with a goal and the line showing | The order of its parts is read | The line comes first, then the tiles, then Savings, then Goals | R7 |
| T6 | Home in the same three states | Its filled buttons are counted | There is one each time, and it reads "Add a saving" | R8, R22 |
| T7 | A household whose setup ended with a goal, and one that skipped | A member of each reads the line | Each line has its own wording, a tick and a "Dismiss" button | R9, R10, R11 |
| T8 | A household that skipped the goal, with the line not dismissed | A member adds a goal, then opens Home | The line now reads that Savings and Goals are switched on | R9 |
| T9 | Home with the line showing, and page scripts switched off | A member presses "Dismiss", then signs in from a second browser | Home shows without the line both times | R12, R14 |
| T10 | Two members of one household | One presses "Dismiss". The other opens Home twice | The second member sees the line both times | R13 |
| T11 | Home | Its tiles are read | The three labels show in order, and no tile is a button or a link | R15 |
| T12 | A saving with two balances on different dates, then two on one date | Home is opened each time | It shows the later date's amount, then the one entered last | R16 |
| T13 | A household with one saving of 100, then a second of 50 | Home is opened each time | "Total saved" shows $100.00 across 1 saving, then $150.00 across 2 savings | R17 |
| T14 | A goal of 500 with a saving of 100, then a second goal of 200 with no saving | Home is opened each time | The tile shows $400.00 across 1 goal, then $600.00 across 2 goals | R18 |
| T15 | A household whose setup ended with no goal | A member opens Home | The tile reads "No goal yet" with its line. The Goals part shows its sentence, no row and no bar | R19, R38 |
| T16 | Two savings whose current amounts have different dates, entered by two members | Home is opened | "Last updated" shows the later date, and the name Google gave the member who entered it | R20, R27 |
| T17 | Two savings whose current amounts have the same date, entered by two members | Home is opened | "Last updated" names the member who entered the later one | R21 |
| T18 | Three savings and three goals, added with names out of alphabetical order | Home is opened | The rows of each part are in the order they were added | R23, R30 |
| T19 | A saving that counts toward "Test Goal", and one that counts toward none | Their rows are read | Each shows its name, amount, "Updated", the date typed, "by" and a name. One ends with the goal's name, the other with "no goal yet" | R24, R25, R26 |
| T20 | Home with two savings and two goals | The buttons of each row are read, by eye and as assistive technology reads them | Each saving has "Update balance" and "Edit saving". Each goal has "Edit goal". Each is read with its row's name | R28, R31, R47 |
| T21 | Home with a goal | The Goals part is read | It has its heading and "Add a goal". The row has the name, a bar, and a sentence with the drawn words | R29, R31, R32 |
| T22 | A goal of 500 with savings of 100 and 50, and a goal of 200 with no saving | Their rows are read | The first shows $150.00 saved and $350.00 still needed, with the bar at 30 percent. The second shows $0.00 saved and an empty bar | R33, R34, R35 |
| T23 | A goal of 100 with a saving of 150, and a goal whose date is set in the past by the test | Their rows are read | The first shows $0.00 still needed and a full bar. Neither row has a tag or other wording | R34, R35, R37 |
| T24 | A goal that is part saved | The bar's colors are measured | The fill is the line's green, and the track has a solid edge in the color of a field's edge | R36 |
| T25 | A saving of 1250.5, with the date January 5, 2027 set by the test | Home is opened | It shows "$1,250.50" and "Jan 5, 2027" | R39, R40 |
| T26 | Savings of 0.10 and 0.20, with Home opened | The total is read, then the database | The total is $0.30. No table holds a total, a share or a count | R41 |
| T27 | Home, for a household made in the test | Its page source is read | The only names and figures in it are the ones the test gave, or sums of them | R42 |
| T28 | Home with a saving and a goal | Each of its five form buttons is pressed | Each opens its form, for that row's saving or goal, at an address of its own | R43, R44, R45, R46 |
| T29 | Each of the five forms, filled in | It is saved, then opened again and canceled | Home opens both times. The cancel changes nothing | R46, R54 |
| T30 | Home | The navigation is read, and each link followed | Home is marked as in view. All four are links with no label. Three open the short page, which leads back to Home | R48, R49 |
| T31 | Home at 1440 and at 390 pixels | "Sign out" is chosen, then Home is opened | The sign-in screen shows both times. On the phone, "Sign out" was in the open menu | R50 |
| T32 | A household whose setup has not ended | A member opens the address of each of the five forms | Home opens each time, with the current step marked | R52 |
| T33 | A member of one household | They open the three addresses that name a saving or goal, for another household's, then for none that exists | The page-not-found screen shows each time, and it is the same page | R53 |
| T34 | A household with two goals | A member opens "Add a saving" | The trail, heading, four labels, help lines and "$" show. The typed fields are empty. The list holds "No goal yet", which is picked, then both goals in Home's order | R55, R56, R57, R58, R59 |
| T35 | The form "Add a saving" | A name, an amount, a date and a goal are saved | The household has a second saving with one balance. It counts toward that goal, and Home lists it | R61 |
| T36 | The form "Add a saving" | It is saved with each field wrong in turn, as in T8 and T11 to T14 of the entry specification | Each is refused with the message step 2 gives, and nothing is saved | R60 |
| T37 | A household with a saving named "Test Saving" | A second saving is added with the same name | Both exist, and Home lists both | R62 |
| T38 | A saving named "Test Saving" | A member presses its "Update balance" | The trail ends with that name. The heading, two empty fields, the "$" and both help lines show | R63, R64, R65 |
| T39 | The balance form | A new amount is saved with a later date | The saving has two balances, and the first is unaltered. Home shows the new amount and date | R67 |
| T40 | The balance form | It is saved with the amount empty, as -5 and as 1.999. Then with no date, and with a date two days ahead. Then with 1,250.50 | Each of the first five is refused with its message. The last is stored as 1250.50 | R66, R98 |
| T41 | The balance form | It is saved with the amount and date of the current amount | The saving still has one balance, and Home opens | R68 |
| T42 | The balance form | An amount is saved with a date before the current amount's date | The saving has two balances. Home shows the same amount and date as before | R69 |
| T43 | A saving that counts toward a goal | A member presses its "Edit saving" | The trail ends with its name. The name field holds it, the list is set to its goal, and both help lines show. No amount and no date field shows | R70, R71, R72, R73 |
| T44 | The form "Edit the saving" | It is saved with the name empty, with 61 characters, then with a new name | The first two are refused. The third renames the saving, every balance is kept, and Home opens | R74, R75 |
| T45 | A saving that counts toward one of two goals | It is moved to the second goal, then to "No goal yet" | It counts toward the second goal only, then toward none. Both goals' rows on Home change each time | R76 |
| T46 | A household with two savings | A member opens "Add a goal" | The trail, heading, four fields and help lines show. The typed fields are empty and no box is ticked. Both savings are listed in Home's order. The buttons are "Save goal" and "Cancel" only | R77, R78, R79, R82 |
| T47 | A saving that counts toward a goal | "Add a goal" is read, then the database is asked to link the saving to a second goal | The saving cannot be ticked and shows why. The database refuses the link | R80 |
| T48 | The form "Add a goal" | One goal is saved with a saving ticked, and another with none ticked | Both goals exist, the first with its saving. Home shows both | R83 |
| T49 | The form "Add a goal" | It is saved with the name empty, the target empty, a target of zero, no date, and today's date | Each is refused with the message step 3 gives | R81 |
| T50 | A goal with one saving counting toward it, and a second saving that counts toward none | A member presses "Edit goal" | The trail ends with the goal's name. The fields hold its saved values, and only its own saving is ticked | R84, R85 |
| T51 | The form "Edit the goal" | Every typed field is changed, the first saving's tick removed and the second ticked | The goal holds the new values. Only the second saving counts toward it. Home opens | R86 |
| T52 | A goal whose date is set in the past by the test | Its name is changed and saved. Then its date is changed to today and saved | The first save works. The second is refused with "Use a date after today." | R87 |
| T53 | Two members with a goal form open each, and one free saving | The first saves a goal with the saving ticked. The second then does the same for another goal | Nothing of the second save is stored. The form shows again, with the saving marked as counting toward another goal | R88 |
| T54 | The form "Add a saving" | It is saved with all three typed fields wrong | Three messages show at once, each beside its field with an icon and a thicker edge. What was typed is still there | R89 |
| T55 | The app's database account, acting for a member | It asks to store an empty name, an amount below zero, a date in the future, and a target of zero | The database refuses each | R90 |
| T56 | Each of the five forms, with page scripts switched off | It is saved | Each save is stored | R91 |
| T57 | A request from another site, to each of the five forms and to "Dismiss" | It is sent to the app | Each is refused, and nothing changes | R91 |
| T58 | A refused save of each of the five forms | The address and the cookies are read | Neither holds what was typed | R92 |
| T59 | Two members of one household | One adds a saving. The other updates its balance. Each then renames it, one after the other | Every save works, and the saving has the second name. Each balance names the member who entered it, with the time | R93, R94 |
| T60 | A household taken through all five forms, with a rename, a move and a changed target | The record of changes is read | Each save listed in R95 has its row, with the person, the time and the values before and after | R95 |
| T61 | A member who has dismissed the line | The record of changes is read | It holds no row for the dismissal | R96 |
| T62 | A saving and a goal named with angle brackets | They are saved, then Home and each form that shows them are opened | Each name shows as typed, and the page holds no element made from it | R97 |
| T63 | A signed-in person | They ask to add a saving, a balance or a goal to a household they do not belong to, and to change one of its savings and goals | Nothing is saved and nothing is recorded | Access rules |
| T64 | A member of one household | They ask for another household's savings, balances, goals and links | The database returns nothing | Access rules |
| T65 | The app's database account | It asks to alter a balance, then to remove one | The database refuses both | Access rules |
| T66 | Home with a goal, with no goal, and on a later visit | Each is shown at 1440 and at 390 pixels | Each matches its drawing and measures as R100, R101 and R104 say. None scrolls sideways | R99, R100, R101, R104 |
| T67 | A saving and a goal with names of 60 characters, and an amount of 999,999,999.99 | Home is shown at 390 pixels | Every name and figure shows in full, and the page does not scroll sideways | R102 |
| T68 | The five forms | Each is shown at 1440 and at 390 pixels | Each matches its drawing, measures as R103 and R104 say, and does not scroll sideways | R103, R104 |
| T69 | Home and the five forms | Every color pair is measured, every control is reached with Tab, and each form's filled buttons are counted | Each pair meets its figure, and each control shows a focus outline. Each form has one filled button, placed first | R105, R106 |

## 5. Access rules

| Who | May | May not |
|---|---|---|
| A visitor with no session | Open the sign-in screen | Open Home or any of the five forms |
| A member of a household | See its Home. Add a saving or a goal, update a balance, and edit its savings and goals. Dismiss the line for themselves | See or change any other household's savings or goals. Dismiss the line for another member |
| The administrator | What the sign-in specification allows | See or change a household's savings or goals, unless they are a member of it |

- The database returns and changes only rows of a household the person belongs to. The app's check sits on top of that, not in place of it.
- The app's database account cannot write to these tables directly. It asks the database to make each save for the signed-in person.
- No account the app uses can alter or remove a balance. A balance is only ever added.
- The database refuses a second goal for one saving, whatever the app sends.
- A member can set the dismissal on their own membership only.
- The record of changes can be read by members of that household only. The app's account cannot alter or remove a row in it.

## 6. Data model

Home stores no figure. The forms use the four tables the entry specification makes.

| Table | Use here | Change |
|---|---|---|
| `households` | The date setup ended decides which Home shows. The name shows under the title | None |
| `household_members` | Holds, for each member, when they dismissed the line | One column is added: `setup_line_dismissed_at`, empty until that member presses "Dismiss" |
| `people` | The name Google gave shows after "by" | None |
| `savings` | One row for each saving. "Add a saving" adds one, and "Edit the saving" renames it | One column is added: `created_at`, which puts the rows in order |
| `saving_balances` | Read for each current amount, its date and who entered it. "Add a saving" and "Update the balance" each add a row | None |
| `goals` | One row for each goal. "Add a goal" adds one, and "Edit the goal" changes it | One column is added: `created_at`, which puts the rows in order |
| `goal_savings` | One row for each saving that counts toward a goal. The saving and goal forms add and remove rows | None |
| `change_log` | One row for each save listed in R95 | It now also accepts a goal's target and date, and a saving's goal, as the value changed |

Six points:

- No total, share or count is stored. Each is worked out from the rows above when Home is shown.
- A saving, its first balance and its goal are saved together. So are a goal and its savings, and a saving's move between two goals. Each happens in full or not at all.
- Each save is recorded in the same step. Either both happen or neither does.
- The app asks the database for each save through a step of its own. There is one for each form, and one for "Dismiss".
- A target date in the past is refused by the app and not by the table, as the entry specification says.
- The three columns and the new steps are made by a fourth versioned script. The first three are not edited.

The design record says nothing new is stored for this screen. Two things here are stored: the dismissal, and the time a saving or a goal was added. The owner's answers to Q47 and Q48 in part 10 allow each.

## 7. Settings

This feature adds no setting. It uses the six the sign-in specification lists.

## 8. Outside this specification

- Home with everything entered. Its record is parked until after the first build.
- A tag or a state on a goal, such as reached or past its date. It is a parked question of that record.
- The Savings, Goals and Settings pages. Each gets its own design record.
- Removing or closing a saving or a goal.
- A list of a saving's earlier balances. The rows are kept so a later page can show them.
- A currency other than United States dollars.
- A screen that shows the record of changes.
- Exporting and deleting a household's records.
- A drawing at tablet width. It is part of the Mockups item.

## 9. Steps to finish Specification

| Step | State |
|---|---|
| Requirements written | Done December 26, 2026, in part 3 |
| Acceptance tests described in words | Done December 26, 2026, in part 4 |
| Access rules written | Done December 26, 2026, in part 5 |
| Data model written | Done December 26, 2026, in part 6 |
| Owner approves the specification | Waiting for the owner. The six questions are answered |

## 10. Questions for the owner

Each has options and a suggestion. The owner answered all six on December 26, 2026, and chose the suggested answer each time. The page is written to those answers.

| No. | Question | Options | Suggested | Answer |
|---|---|---|---|---|
| Q47 | The approved drawing shows one saving and one goal. The forms can add more. In what order does Home list them? | a. Every saving and every goal has a row like the drawn one, in the order added, oldest first. b. The same rows, in order of name, A to Z. | a. The first saving stays where the person first saw it, and a rename moves nothing. It adds one column to each table | a |
| Q48 | How is a dismissed line remembered? | a. For each member, in the database. It stays dismissed on every device, and each member dismisses their own. b. In a cookie in that browser. Nothing new is stored, and the line shows again on another device. | a. A person dismisses it once. It adds one column, where the design record says nothing new is stored | a |
| Q49 | Which date follows "Updated" on a saving's row, and shows in the "Last updated" tile? | a. The date the amount was true, as the person typed it. b. The day the amount was entered into Fledge. | a. It is shown as typed, so no clock or time zone can change it. The name beside it is still the member who entered it | a |
| Q50 | A balance is saved with a date before the saving's current one. Which amount does Home show? | a. The one with the latest date, as now. The older one is kept in the history. b. The one entered last, whatever its date. | a. The Database record and R26 of the entry specification both say the latest date. Home then shows no change after that save | a |
| Q51 | A goal can be reached, and its date can pass. The approved drawing has one row for a goal. What does that row show then? | a. The same sentence. The amount still needed stops at zero, and the bar stops at full. b. Decide a wording for each state now, which answers a parked question of Home with everything entered. | a. It uses only wording the owner approved, and the parked record stays parked | a |
| Q52 | The progress bar is drawn empty. What color fills it? | a. The green of the confirming line, in a track with a solid gray edge. b. The purple of the filled button, in the same track. | a. Purple stays for the one filled button. The green already means done on these screens | a |

Six requirements follow answers from the first-visit Home build and from the entry specification. The owner kept each of them.

| Requirement | Answer it follows |
|---|---|
| R104 | Every button and link is 44 pixels tall, where a drawing gives less |
| R6 | On a phone, the household name sits in the open menu |
| R89 | A message takes the help line's place |
| R95 | Every save of a name is recorded, even an unchanged one |
| R68 | An unchanged amount and date add no balance, because a balance is a figure and not a save |
| R49 | Savings, Goals and Settings open a short page until their own pages are built |

## 11. How it got here

1. The design record was approved by the owner on December 21, 2026, in its first state: one saving and one goal, or no goal yet.
2. The owner approved the entry specification on December 26, 2026. Its answer to Q43 means no page stands in for this screen. The step 2 and step 3 forms are built together with it.
3. Written on December 26, 2026, from the two design records. It has 106 requirements, 69 tests and six questions for the owner.
4. The owner answered Q47 to Q52 on December 26, 2026, by button, one at a time. Each answer was the suggested one, so no requirement changed.
