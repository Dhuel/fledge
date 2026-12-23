# Sign-in: build record

| | |
|---|---|
| Feature | Sign-in screens |
| Specification | [sign-in.md](../02_Specification/sign-in.md), approved December 22, 2026 |
| State | Built December 22, 2026. All 26 acceptance tests pass. Waiting for review |
| Library | Better Auth 1.7.31, pinned to that exact version |

This page says what was built, which test covers which requirement, what could not be tested, and what the owner does next.

Sign-in is not live. No hosted database, no Google credentials and no hosted copy exist yet.

## 1. What was built

| Part | Where | What it does |
|---|---|---|
| Database script | `db/versions/001-sign-in.sql` | Makes the tables in part 6 of the specification, the household rules and the app's permissions |
| Script runner | `scripts/db-apply.mjs` | Applies each versioned script once, in order |
| Sign-in setup | `lib/sign-in/auth.ts` | Sets up the library: Google only, no password, no usage reporting, sessions of 7 days |
| Invitation check | `lib/sign-in/auth.ts` | Refuses an address that is not on the list or not verified, and records the refusal |
| Refused address | `lib/sign-in/refusal.ts` | Carries the address Google gave to the refused screen |
| Settings | `lib/auth.ts` | Reads the five settings, and names the first one that is missing |
| Household rules | `lib/households.ts` | Reads a person's household under the rules the database enforces |
| Route protection | `proxy.ts`, `lib/session.ts` | Sends a visitor without a session to the sign-in screen |
| Sign-in button | `app/sign-in/google/route.ts` | Sends the browser to Google |
| Return from Google | `app/api/auth/callback/google/route.ts` | The one address of the library that the app opens |
| Sign out | `app/sign-out/route.ts` | Ends the session at once |
| Daily job | `lib/jobs.ts`, `app/api/jobs/remove-old-refusals/route.ts`, `vercel.json` | Removes refusal records older than 30 days, for a request that carries its secret |
| Screens | `app/sign-in`, `app/welcome`, `app/not-invited` | The five drawings on the sign-in design record |
| Home | `app/page.tsx` | A landing page. See part 5 |
| Owner's commands | `scripts/invitations.mjs` | Adds an address, removes an address, and shows the list |

## 2. Which test covers which requirement

The tests are in three files.

| File | Tests | What it runs against |
|---|---|---|
| `tests/sign-in.test.mjs` | 15 | The database, the settings and the owner's commands |
| `tests/app/sign-in.test.mjs` | 22 | Whole sign-ins through the built app |
| `tests/app/screens.test.mjs` | 8 | Each screen, opened in a browser at 1440 and 390 pixels |

Every test uses a stand-in for Google and a throwaway Postgres database on the computer that runs it. A test that asks for any outside address fails.

| Test | Result | Covers | File |
|---|---|---|---|
| T1 | Passes | R3, R4, R12 | `tests/app/sign-in.test.mjs` |
| T2 | Passes | R5, R11 | `tests/app/sign-in.test.mjs` |
| T3 | Passes | R6, R7, R8 | `tests/app/sign-in.test.mjs` |
| T4 | Passes | R3 | `tests/app/sign-in.test.mjs` |
| T5 | Passes | R9 | `tests/app/sign-in.test.mjs` |
| T6 | Passes | R10 | `tests/app/sign-in.test.mjs` |
| T7 | Passes | R13 | `tests/app/sign-in.test.mjs` |
| T8 | Passes | R15 | `tests/app/sign-in.test.mjs` |
| T9 | Passes | R14 | `tests/app/sign-in.test.mjs` |
| T10 | Passes | R14 | `tests/app/sign-in.test.mjs` |
| T11 | Passes | R18, R19, R28 | `tests/app/sign-in.test.mjs` |
| T12 | Passes | Access rules | `tests/sign-in.test.mjs` |
| T13 | Passes | R1 | `tests/app/sign-in.test.mjs` |
| T14 | Passes | R22, R23 | `tests/app/screens.test.mjs` |
| T15 | Passes | R21 | `tests/sign-in.test.mjs` |
| T16 | Passes | R25, R27 | `tests/app/sign-in.test.mjs` |
| T17 | Passes | R26 | `tests/app/sign-in.test.mjs` |
| T18 | Passes | R2 | `tests/app/sign-in.test.mjs` |
| T19 | Passes | R16 | `tests/app/sign-in.test.mjs` |
| T20 | Passes | R17 | `tests/sign-in.test.mjs` |
| T21 | Passes | R1, R20 | `tests/sign-in.test.mjs` |
| T22 | Passes | R24 | `tests/app/sign-in.test.mjs` |
| T23 | Passes | R30, R31 | Both sign-in files |
| T24 | Passes | R29, R32 | `tests/sign-in.test.mjs` |
| T25 | Passes | R32 | `tests/sign-in.test.mjs` |
| T26 | Passes | R34 | Both sign-in files |

T11 was the open question in the specification. It now passes through a whole stand-in sign-in, a first one and a second one. The token columns, the picture, the network address and the browser description are all stored empty.

The database also refuses a row that holds one of those values. A mistake in the app would stop a sign-in, and would not store the value.

R33 has no test, as the specification says. It is a fact the owner sets by running the command once.

## 3. What could not be tested, and why

| Not tested | Why | What covers it instead |
|---|---|---|
| A sign-in with the real Google | No Google credentials exist yet | The stand-in answers the same request the library sends to Google |
| The app against a hosted database | No hosted database exists yet | A real Postgres server, version 18, runs on the computer for each test run |
| The session cookie in a real browser over a secure connection | The built app is tested over a plain local connection | T20 runs sign-in at a secure address and reads the cookie it sets |
| The daily job running on its schedule | The schedule runs only on the hosting provider | T17 and T26 call the job as the provider would. The schedule is read from `vercel.json` |
| Each screen compared with its drawing by eye, on a hosted copy | No hosted copy exists yet | T14 compares the words and measurements. Each screen was also viewed at both widths during the build |

## 4. Choices made in the build

The specification left these to the build. The owner may change any of them.

| Choice | Reason |
|---|---|
| The library's start-up check of the tables is off | It asks for a picture column. The specification gives `people` no picture column, so the check cannot pass |
| The app opens one address of the library, the return from Google | Sign-in and sign-out go through the app's own two addresses. A password address does not exist in the app at all |
| With no session, a password request is sent to the sign-in screen | R13 covers every address. With a session, the same request finds no such address |
| The refused address is carried in a signed cookie for 10 minutes | A refused person has no session. The address is never put in a web address |
| The daily job is locked with the setting `CRON_SECRET` | The owner decided this on December 22, 2026, as R34. The name is the one Vercel sends, read from its documentation |
| A missing or empty `CRON_SECRET` refuses every request to the job | The job is never open by accident. Sign-in does not need the setting, so the app still starts |
| A session is renewed on every page view | R14 says any use gives 7 more days. Each page view writes one row |
| One address joins one household | The invitation list holds each address once |
| "Sign out" is a button drawn as a link | Ending a session changes something, so it is sent as a form and not opened as a link |
| "What Fledge keeps about you" opens the public sign-in design record | The privacy notice is not written yet. The link changes when it is published |
| An error the screens do not cover returns to the sign-in screen, with no message | The design has no drawing for it. One example is closing Google's window halfway |
| Test addresses end in `.example` | The file check allows that ending. It does not allow `example.test` |

Additions to the data model in part 6:

- A `households` table, which the invitation list points to. It is one of the nine tables on the Database record.
- A `schema_versions` table, which records the scripts already applied.
- Three more library columns on `linked_accounts`: two token end times and the permissions Google granted. They stay empty too.
- Rules on `sessions` and `linked_accounts` that refuse a row with a token, a password, a network address or a browser description.

## 5. What is not built

- **Naming the household.** The welcome screen's "Name your household" button leads to Home for now. The step waits for its own specification.
- **Home on a first visit.** Its specification was approved on December 22, 2026, and it is not built yet. The page shows its title, the name Google gave, the household's name once it has one, and "Sign out". It shows no setup steps, no savings, no goals and no figures.
- **The privacy notice.** It is outside the sign-in specification, and it is a step of the release.
- **A screen for the invitation list.** The first version uses the owner's commands.

## 6. What the owner does next

No step here was done in the build. No secret was read, asked for or written.

1. **Create the database**, then apply the tables. Set `DATABASE_URL` to the owner's connection in a terminal, and run `npm run db:apply`.
2. **Create the app's database account.** Run `create role` for a new sign-in account, with `in role fledge_app` and a password of your own. Make it with SQL, and confirm that its `rolbypassrls` value in `pg_roles` is false.
3. **Create the Google credentials.** Choose a web application. Ask for the email address and the basic profile only.
4. **Give Google the return address.** It is the site's address followed by `/api/auth/callback/google`.
5. **Fill in the six settings** with the hosting provider. Their names are in [the settings list](../docs/SETTINGS.md). `DATABASE_URL` is the app's account, not the owner's.
6. **Make the value of `CRON_SECRET`** a random one of at least 16 characters. Without it the daily job removes nothing.
7. **Add your own address** to the invitation list, by R33. Run `npm run invitations -- add --new-household`, and type the address when asked.
8. **Publish the privacy notice** before the first invited person signs in.

The commands for the list:

```
npm run invitations -- add --new-household
npm run invitations -- add --household "Name"
npm run invitations -- remove
npm run invitations -- list
```

Each one asks for the address. An address given on the command line is refused, so it is not kept in the terminal's history.

## 7. Steps to finish Build

| Step | State |
|---|---|
| Tests written before the code | Done December 22, 2026. The tests were committed first, marked as not done |
| Tests pass | Done December 22, 2026. All 26 acceptance tests pass |
| Automated checks pass | Done December 22, 2026. `npm run check` passes |
