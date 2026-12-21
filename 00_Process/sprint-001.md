# Sprint 001: Data and sign-in

December 22, 2026 to January 4, 2027.

**Goal:** choose the database and how services are built, take sign-in through Specification, and finish the design of the first-visit Home.

## Items

| Item | Done when |
|---|---|
| Database | Set up empty on Neon, with its tables, access rules and backup designed |
| Services | Design approved, and a bare app that passes the checks |
| Sign-in | Design approved, then specification approved |
| First-visit Home | Design approved, all six steps |
| Build script | The script that builds the design pages lives in this repository |
| Approvals | The owner approves the name and the colors |

## Order of work

The order follows what each item depends on. Rows marked for the owner are the points where work stops until a decision is made.

| When | Work | Owner decision |
|---|---|---|
| December 22 | Move the script that builds the design pages into the repository | |
| December 22 | Approve the name and the colors | Approval |
| December 22 to 23 | Design the tables, the rules that keep households apart and the backup | |
| December 24 | Approve the database design. The services design was approved in planning | Approval |
| December 26 to 28 | Set up the empty database, and a bare app that passes the checks | |
| December 26 to 28 | List the standards, access rules and data for sign-in | |
| December 29 | Agree the sign-in mockups and approve its design | Approval |
| December 30 to January 1 | Write the sign-in specification | |
| January 2 | Approve the sign-in specification | Approval |
| January 2 to 3 | First-visit Home: agree the redrawn mockup, then its standards, access and data | Approval |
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
| Savings and goals | Several savings can count toward one goal. |
| First visit | Three steps: name the household, add a first saving, set a first goal. |
| Naming a household | The first person names it. A person who joins later sees that name and is not asked again. |

## How the sprint is run

- **Availability.** The owner is available throughout, so no decision point is moved for a holiday.
- **Cost.** Each database and hosting option is shown with its free tier and its paid price side by side. The choice is made per option.
- **Approvals.** Each decision goes to the owner on its own, the day it is ready, with its options and a suggested answer.

## Risks

- **December 24 is the hinge.** The database and services choices unblock the app setup, the sign-in data model and the last two Design steps of the first-visit Home. A late choice moves everything after it.
- **The first-visit Home is the most exposed item.** It cannot finish until sign-in and the database are settled. It is the first item to move to sprint 002 if time runs short.

## New this sprint

- Database and Services are tracked as features, so each choice passes the same Design steps as a screen.
- The `02_Specification` folder is created when sign-in reaches that stage.
