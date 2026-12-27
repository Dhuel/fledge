# Home once set up and entering your information: review record

| | |
|---|---|
| Features | Entering your information, and Home once set up |
| Build records | [information-entry.md](../03_Build/information-entry.md) and [home-set-up.md](../03_Build/home-set-up.md) |
| Specifications | [information-entry.md](../02_Specification/information-entry.md) and [home-set-up.md](../02_Specification/home-set-up.md) |
| State | Reviewed on December 27, 2026. Approved by the owner the same day. Not live |

The two features were built together, as the owner decided, so they are reviewed together. Neither is live. No hosted copy, hosted database or Google credentials exist yet.

## 1. Steps

Both features are still in Build in the records. One Build step is open, and part 5 says why.

| Step | State |
|---|---|
| Tests pass | Done December 27, 2026: 200 tests and 189 app tests |
| Automated checks pass | Done December 27, 2026 |
| Tests written before the code | Open. See part 5 |
| Reviewed by an agent that did not write it | Done December 27, 2026. See parts 2 and 3 |
| Built screens checked against their drawings | Done December 27, 2026, in [the gallery](../01_Design/gallery.html). See part 4 |
| Clean-up pass | Done December 27, 2026. See part 6. The owner has not yet confirmed this step |
| Owner approves the build | Approved by button on December 27, 2026 |

## 2. What the overseer's review did

Each stage was written by a helper agent. The overseer, which wrote none of it, reviewed each before it was committed.

| Check | Result |
|---|---|
| The full check, run again after each stage | Passed. Stage 1: 176 tests and 117 app tests. Stage 2: 200 tests and 189 app tests, none parked |
| The two database scripts, read line by line | Every save runs through a database step that checks the person is a member. The app's account cannot write to the tables |
| Balances | A balance is only ever added. No step alters or removes one |
| One goal for a saving | The table refuses a second goal for a saving, and a saving or a goal of another household |
| The server code for each form | Each value is checked on the server and again by the database. A request from another site is refused |
| The built Home at 1440 and 390 pixels, and "Add a saving" | Looked at by eye. Nothing is clipped, and nothing scrolls sideways |
| Secrets and addresses | None in the repository. Tests and pictures use made-up names and figures |

## 3. What the independent tester found

A separate session tested each stage from its own copy. It edits nothing, and it reported to the overseer of all sections.

| Stage | Result |
|---|---|
| Setup steps 2 and 3 | No faults. Its test counts matched. Both forms were tried by hand at 1440 and 390 pixels, with every refusal message |
| Home once set up and the five forms | No faults. Its test counts matched. Every sum and bar share was worked out again by hand, correct to the cent |

By hand it also tried two members in one household, a name of 60 characters, markup typed in a name, and two savings with one name. It tried every page with no session.

It did not try these by hand, so only the automated tests cover them: two members ticking one saving at once, page scripts switched off, a request from another site, contrast, and the focus outline.

## 4. The screens beside their drawings

The gallery compares 25 built screens with their drawings. None scrolls sideways at 1440 or 390 pixels.

- At the review, 11 screens matched their drawing and 14 differed in the frame only. Those drawings showed the navigation before it was grouped.
- The 14 drawings were redrawn on December 27, 2026, with the navigation the build has. The earlier "Redraw it" from the owner covers the same kind of difference.
- Now 24 screens match their drawing. The build was not changed.
- One drawing shows a saving that already counts toward another goal. That cannot happen during setup. A test covers it, and the call stays.

## 5. Points raised by the review

| Point | What happens |
|---|---|
| The tests of stage 1 were written in the same sitting as its code, not before it | Recorded in the build record. The Build step stays open until the owner decides |
| The browser tests of stage 2 were written after its code. The rest were written first | Recorded in the build record. Their first run found two faults, and both were fixed |
| An unknown saving or goal address shows the framework's own page, which has no way out | Drawn on December 27, 2026, as [an address that leads nowhere](../01_Design/screens/6-not-found.html). It is not built, and it waits for the owner |
| The record of changes gained a column that names the saving or goal | Needed because two savings may share a name. The specification's part 6 does not list it |
| "Today" is the date in UTC. A saving's date may be one day ahead of it | A person far west of UTC may be refused tomorrow as a target date for some hours. Accepted for now |
| "Counts toward" is the browser's own list control | The drawing shows a field with a chevron. Accepted for now |
| Two savings with one name look the same on Home | Raised by the tester. Listed for the Savings page design |
| Nothing shows that an older balance was kept | Raised by the tester. A list of earlier balances is outside the specification |
| A reached goal shows no sign that it is done | The owner chose the same row with no new wording. The parked record holds the question |
| The entry specification lets "Change" add a balance with an earlier date, which then never shows | The same rule as the owner's answer to Q50. Listed for the owner |

## 6. The clean-up pass

The pass looks for what the work left behind, removes it, and runs the full check again.

| Looked for | Found | What happened |
|---|---|---|
| Styles no screen uses | None | Nothing to do |
| Code nothing calls | Two values were shared with other files that never used them | Both are now kept inside their own file |
| Tests parked or switched off | None. The two parked in stage 1 pass since stage 2 | Nothing to do |
| Stopgap code | The stopgap Home of stage 1 | Replaced by stage 2 |
| Gallery pictures no screen uses | None | Nothing to do |
| Branches and working copies | None made by this work | Nothing to do |
| Scratch files | Eight log and script files in the session's own scratch folder, outside the repository | Left in place until the owner confirms the rule |
| A helper kept under an old name | `tests/helpers/savings-stand-in.mjs` wrote a real saving | Renamed to `tests/helpers/first-saving.mjs` in the later clean-up |

The full check passed after the pass.
