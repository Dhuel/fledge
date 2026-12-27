# Sprint 001: Data and sign-in

December 22, 2026 to January 4, 2027.

**Goal:** choose the database and how services are built, take sign-in through Specification, and finish the design of the first-visit Home.

## Items

| Item | Done when |
|---|---|
| Database | Set up empty on Neon, from the approved design |
| Services | Design approved, and a bare app that passes the checks |
| Sign-in | Design approved, then specification approved |
| First-visit Home | Design approved, every step |
| Build script | The script that builds the design pages lives in this repository |
| Approvals | The owner approves the name and the colors |
| Logo usage | The guideline for drawing, sizing and placing the logo is approved |
| Mockups | Every mockup is redrawn with the centered logo, and a tablet-width mockup is agreed |
| Entering your information | Its screens are drawn and agreed |
| Home once set up | Its screen is redrawn and agreed |

## Order of work

The order follows what each item depends on. Rows marked for the owner are the points where work stops until a decision is made.

| When | Work | Owner decision |
|---|---|---|
| December 22 | Move the script that builds the design pages into the repository | |
| December 22 | Approve the name and the colors | Approval |
| December 22 to 23 | Set up the empty database on Neon. The tables were designed in planning | |
| December 24 | Choose the sign-in library, and write the sign-in specification | |
| December 26 to 28 | Build a bare app that passes the checks | |
| December 26 to 28 | List the standards, access rules and data for sign-in | |
| December 29 | Approve the sign-in specification | Approval |
| December 22 to 29 | Agree the screens for entering your information, when the owner has reviewed them | Approval |
| December 30 to January 3 | Redraw Home once set up. Redraw every mockup with the centered logo, and draw a tablet-width mockup. These days were free because their designs were approved in planning | |
| January 3 | Agree the tablet-width mockup | Approval |
| January 4 | Sprint review and lessons | Review |

## Decided in planning

These were settled on December 21, 2026, while the sprint was planned.

| Subject | Decision |
|---|---|
| First version | Savings and goals, plus the settings they need. No connection to bank or broker accounts yet. |
| Data | Fledge never shows invented data. Real data lives only in the database, never in this repository. |
| Tests | The rule covers what people see. Tests may use plain inputs, such as 100 plus 50. |
| Database | Hosted Postgres on Neon. Each household's rows are kept apart inside the database. A scheduled backup runs from the start. |
| Framework and hosting | Next.js on Vercel. Fledge is a website people sign in to, with no self-hosting for now. |
| Where the code lives | The framework's usual place. |
| Export and delete | Every screen's design accounts for exporting and deleting a person's records. |
| Sign-in | Google only, through a library inside the app. Fledge keeps no password. |
| Households | Several people can share one. Everyone in it can change its savings and goals, and each change is recorded. |
| Invitations | Only the owner invites. An address is added to a list and Fledge sends no email. |
| A saving | A balance the person updates. Every update is kept. |
| Savings and goals | Several savings can count toward one goal. A saving counts toward one goal at most. |
| Administrator | Manages invitations and sees no household's figures but their own. |
| Deleting | Records are removed at once, with an export offered first. Backup copies age out within 30 days. |
| First visit | Three steps: name the household, add a first saving, set a first goal. |
| Naming a household | The first person names it. A person who joins later sees that name and is not asked again. |
| License | MIT. Fledge is open source. The name and the logo mark stay outside the license. |
| What stays private | Specialized functions stay in the private app. Fledge calls them through an interface when it needs their results. |

## Added after planning

Logo usage was added on December 21, 2026, at the owner's request. It is tracked as its own feature, so the approved name and logo mark are not reopened. The guideline was approved the same day, and the item is done.

The guideline left three follow-ups, which the owner accepted on December 21, 2026. They form the Mockups item:

- The first-visit Home mockup draws the logo mark in a 24 pixel box. It is redrawn at 22 pixels.
- Every mockup is redrawn with the centered drawing of the mark.
- A tablet-width mockup is drawn and agreed.

The two screens not yet drawn were added on December 21, 2026, at the owner's request. Entering your information was drawn the same day, before the sprint began, so it moves no other item. Home once set up was first planned for December 30 to January 3. Its first state was drawn on December 21 as well, because the entry screens lead to it and the owner asked for the flow to be designed as a whole. The two are reviewed together.

Home with everything entered was added on December 22, 2026, at the owner's request. The owner asked to see Home with all its data before anything is built. After seeing the first drawing the same day, the owner parked it until after the first build. The sign-in build may start, landing on the first-visit Home, and that Home is reworked to sit closer to the current app. The parked item stays in the list, not done. The owner then chose a simpler first-visit Home from three drawn options and approved it on December 22, 2026. It replaces the screen approved the day before.

Sign-in was built on December 22, 2026, ahead of the plan, which reached only its specification in this sprint. It was built tests first, reviewed by a second agent and merged. It is not live: the hosted copy, the database tables, the Google credentials and the privacy notice are still to come, each on the owner's word. The owner approved the build on December 26, 2026, after its screens were checked against their drawings.

The specification for the first-visit Home was added on December 22, 2026, also ahead of the plan. The owner had approved its simpler design that day. The owner approved it the same day.

Home and step 1 were built on December 22, 2026, tests first, and merged on December 23, 2026. The owner kept the build's working answers. Nothing is released until the forms behind steps 2 and 3 exist.

The specification for Entering your information was drafted on December 22, 2026, ahead of the plan. It covers the forms behind setup steps 2 and 3, and it waits for the owner with five questions. The owner answered the five on December 26, 2026. The forms are built together with Home once set up, so their build waits for that screen's specification. The owner approved the specification the same day.

The specification for Home once set up was drafted on December 26, 2026, also ahead of the plan. It covers Home after setup and the five forms reached from it, and the owner answered its six questions and approved it the same day. Its build is next.

Both were approved by the owner on December 21, 2026. Still to design, and proposed for the plan of sprint 002: the Savings, Goals and Settings pages, which also hold removing a saving or a goal and exporting or deleting a household's records.

## How the sprint is run

- **Availability.** The owner is available throughout, so no decision point is moved for a holiday.
- **Cost.** Each database and hosting option is shown with its free tier and its paid price side by side. The choice is made per option.
- **Approvals.** Each decision goes to the owner on its own, the day it is ready, with its options and a suggested answer.

## Approved in planning

The designs for Services, Database, Sign-in and the first-visit Home were all approved on December 21, 2026, before the sprint began. The first-visit Home item is done.

## Risks

- **The owner's Google sign-in credentials.** Sign-in cannot be built or tested until the owner creates them. They are not needed for the specification.
- **A privacy notice is owed** before the first invited person signs in.
- **The database password is reset before the tables are applied.** It was shown on a screen in a private conversation while the database was being set up. The database is empty, so nothing is at risk, and the owner resets the password before any table or record goes in. The owner reset it on December 22, 2026, so this step is closed on the owner's word. Applying the tables is still its own step, asked for separately once the database is connected to Fledge.
- **The database is connected to the right project.** The owner created it on December 21, 2026. It is connected to Fledge once the app has a project with the hosting provider, in this order: remove the first connection, set up the Fledge project, connect the database to it. The owner removed the first connection on December 22, 2026. The other two steps are open.

## Carried to the next sprint

Found in the review of the first build on December 27, 2026. None needs a decision now.

- **A balance saved with an earlier date never shows.** Home shows the amount with the latest date. The balance form should say so when the date typed is earlier than the latest.
- **Two savings with the same name look the same on Home.**
- **Nothing shows that an older balance was kept.**
- **A reached goal shows no sign that it is done.** This follows the owner's answer to Q51, and is raised again with the Goals page.
- **An address that leads nowhere** is drawn and waits for the owner, then for its specification and build.

## Lessons so far

Lessons are written at the sprint review. These are recorded early.

1. **Design across record boundaries, and check the last screen of a flow as carefully as the first.** On December 21, 2026, the end of setup was drawn as a finished list with nothing after it. The design had been split where one record ends and the next begins, and the reviews before the owner's passed it. The owner caught it. Setup now ends on Home once set up, the first visit is walked step by step, and the design standards say that no screen is a dead end.
2. **A fresh copy of the repository needs its own commit address set before the first commit.** On December 26, 2026, seven commits were published from a new computer with the computer's own address, not the private GitHub address used before. The setting lives in each copy and did not come across. The files and the messages were checked before publishing, and the author field was not. The author check now reads it before every commit.

## New this sprint

- Database and Services are tracked as features, so each choice passes the same Design steps as a screen.
- The `02_Specification` folder is created when sign-in reaches that stage.
