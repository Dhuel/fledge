# Sign-in: specification

| | |
|---|---|
| Feature | Sign-in screens |
| Design record | [1. Sign-in screens](../01_Design/screens/1-sign-in.html), approved December 21, 2026 |
| State | Approved by the owner on December 22, 2026 |
| Sprint | 001, Data and sign-in |

This page says what sign-in does, how it is tested, who may do what, and what is stored. The owner approved it on December 22, 2026, so the Build stage may begin.

## 1. What was already decided

| Decision | Where it is recorded |
|---|---|
| Sign in with Google only. Fledge keeps no password. | Sign-in design record |
| Only an address on the invitation list can sign in. The owner adds addresses. | Sign-in design record |
| Sign-in is provided by a library inside the app, with its data in Fledge's own database. | Services design record |
| The library is Better Auth. | Decisions ledger, December 22, 2026 |
| A session ends after 7 days without use. | Decisions ledger, December 22, 2026 |
| Addresses are added to the invitation list by a command the owner runs. A screen is designed in a later sprint. | Decisions ledger, December 22, 2026 |
| The network address and browser description are not kept with a session. | Decisions ledger, December 22, 2026 |
| An address taken off the list can no longer sign in, and its open sessions end. | Decisions ledger, December 22, 2026 |
| A refusal record is kept for 30 days. | Decisions ledger, December 22, 2026 |
| An address Google has not confirmed sees two changed lines on the refused screen. | Decisions ledger, December 22, 2026 |
| The list starts with the owner's own address only, for testing. | Decisions ledger, December 22, 2026 |

## 2. The library

Three options were looked up on December 22, 2026.

| Option | What was found | Result |
|---|---|---|
| Better Auth 1.7.31 | MIT license, published December 18, 2026. It documents support for Next.js 16. It connects to Postgres directly and keeps sessions in the database. | Chosen |
| Auth.js version 5 | Still a beta release. Its maintainers say it receives security fixes only, and they recommend Better Auth for new projects. | Not chosen |
| Code written for Fledge alone | The small library usually used for this was retired in July 2026. Fledge would own every line of the sign-in security code. | Not chosen |

Four points were checked in the library itself before this page was written.

| Point | Finding | How it was checked |
|---|---|---|
| Password sign-in | Off unless switched on. Fledge never switches it on. | The library's options reference |
| Usage reporting | Off unless switched on. Fledge also sets it off by name. | The library's page on usage reporting |
| Tables it adds | One for people, which Fledge already has, and three more. Their columns are listed in part 6. | Read from version 1.7.31 of the library |
| Renaming | Tables and columns can be renamed, so the library uses Fledge's `people` table. | The library's database page |

Sources: [the Auth.js announcement](https://github.com/nextauthjs/next-auth/discussions/13252), [Better Auth with Next.js](https://www.better-auth.com/docs/integrations/next), [Better Auth options](https://www.better-auth.com/docs/reference/options), [Better Auth usage reporting](https://www.better-auth.com/docs/reference/telemetry) and [the retired library](https://github.com/pilcrowonpaper/arctic).

## 3. Requirements

Each requirement has a number, so a test and a line of code can point back to it.

### Signing in

| No. | Requirement |
|---|---|
| R1 | The only way to sign in is the "Sign in with Google" button. No page asks for a password. |
| R2 | Fledge asks Google for the basic profile and the email address, and nothing more. It keeps the name, the address and the account identifier. |
| R3 | After Google confirms the person, Fledge looks for the email address on the invitation list. Capital letters make no difference. |
| R4 | An address on the list is let in. A person record is made on the first sign-in. |
| R5 | A later sign-in makes no second person record. It updates the name and the time of the last sign-in. |
| R6 | An address that is not on the list is not let in. No person record and no session are made. |
| R7 | Each refusal is recorded with the address, the time and the reason. |
| R25 | An address that Google reports as not verified is refused, even if it is on the list. The refusal is recorded with that reason. |
| R26 | A refusal record is removed 30 days after it was made, by a job that runs every day. |
| R34 | The daily job runs only for a request that carries its secret. Without it the request is refused and nothing is removed. |

### Where a person lands

| No. | Requirement |
|---|---|
| R8 | A refused person sees the screen "This Google account is not on the invitation list", with the address Google gave. |
| R27 | A person refused under R25 sees the same screen with two changed lines. Under the heading: "Google has not confirmed this email address." In the box: "Confirm it with Google, then try again." The heading stays the same, and the screen is drawn on the sign-in design record. |
| R9 | On a first sign-in to a household with no name, the person sees "Welcome to Fledge" and goes on to name it. |
| R10 | On a first sign-in to a household that has a name, the person sees "Welcome to" and that name, then continues to Home. |
| R11 | On every later sign-in the person goes straight to Home. |
| R12 | On a first sign-in the person joins the household their invitation names, and the invitation is marked accepted. |

### Sessions

| No. | Requirement |
|---|---|
| R13 | Every page needs a session, except the sign-in screen and the refused screen. A visitor without one is sent to the sign-in screen. |
| R14 | A session ends when 7 days pass without use. Using Fledge within that time gives the session 7 more days. |
| R15 | "Sign out" and "Not you? Sign out" end the session at once and return to the sign-in screen. On the refused screen there is no session, so "Sign out" only returns there. |
| R16 | "Use another account" on the refused screen opens Google's account chooser. |
| R17 | The session is held in a cookie that page scripts cannot read, sent only over a secure connection. |
| R28 | A session row keeps no network address and no browser description. |

### The invitation list

| No. | Requirement |
|---|---|
| R29 | The owner adds an address with a command, naming the household it joins or asking for a new one. |
| R30 | The owner removes an address with a command. That person can no longer sign in, and their open sessions end at once. |
| R31 | Removing an address deletes nothing else. The person's record and the household's savings and goals stay. |
| R32 | The owner types the address when running the command. No address is written in the repository, in a test or in a script. |
| R33 | The list starts with the owner's own address only. |

### What is not kept

| No. | Requirement |
|---|---|
| R18 | The tokens Google returns are not kept after sign-in. Fledge has no use for them. |
| R19 | The person's Google picture is not stored. |
| R20 | The library's usage reporting is off. |
| R21 | No secret is written in the repository. The settings are named in part 7 and their values are kept with the hosting provider. |

### The screens

| No. | Requirement |
|---|---|
| R22 | The four screens match the approved mockups at 1440 and 390 pixels, with no sideways scroll. |
| R23 | Every button and link is at least 44 pixels tall. No text is smaller than 12 pixels. |
| R24 | Nothing shown is invented. A name or address on a screen is the one Google gave. |

### How R18, R19 and R28 are met

The library saves what Google returns unless told otherwise. It also runs a step of Fledge's own before each save. That step empties the token columns, the picture, the network address and the browser description.

This was tried on December 22, 2026, in version 1.7.31, using the library's own functions for saving an account and a session. All of those columns were stored empty, on a first save and on a later update. A person whose record was refused by the same kind of step was not stored at all.

It has not yet been tried through a whole sign-in with Google, which needs credentials. Test T11 does that in the Build stage. If T11 cannot be made to pass, the choice returns to the owner as a question. The other option, keeping the tokens encrypted, is not decided during the build.

## 4. Acceptance tests, in words

Each test is written in the Build stage before the code that passes it. Tests use a stand-in for Google and plain test addresses, so no real account is used.

| No. | Given | When | Then | Covers |
|---|---|---|---|---|
| T1 | An address on the invitation list, never seen before | It signs in | One person record exists, a session exists, and the welcome screen shows | R3, R4, R12 |
| T2 | The same address | It signs in again | Still one person record, the last sign-in time is newer, and Home shows | R5, R11 |
| T3 | An address that is not on the list | It signs in | No person record, no session, one refusal recorded, and the refused screen shows that address | R6, R7, R8 |
| T4 | An invited address written with different capital letters | It signs in | It is let in | R3 |
| T5 | An invitation to a household with no name | The person signs in for the first time | "Welcome to Fledge" shows, with the button to name the household | R9 |
| T6 | An invitation to a household that has a name | The person signs in for the first time | The welcome shows that name and asks for no name | R10 |
| T7 | A visitor with no session | They open Home | They are sent to the sign-in screen | R13 |
| T8 | A signed-in person | They choose "Sign out", then open Home | They are sent to the sign-in screen | R15 |
| T9 | A session last used 8 days ago | Its holder opens Home | They are sent to the sign-in screen | R14 |
| T10 | A session last used 6 days ago | Its holder opens Home | Home shows | R14 |
| T11 | Any sign-in that succeeds, and a second sign-in by the same person | The stored account, person and session are read | They hold no token from Google, no picture, no network address and no browser description | R18, R19, R28 |
| T12 | A person in one household | They ask for another household's records | The database returns nothing | Access rules |
| T13 | A request to sign in or sign up with an email address and password | It is sent to the app | It is refused | R1 |
| T14 | Each of the four screens | It is shown at 1440 and at 390 pixels | It matches its mockup and does not scroll sideways | R22, R23 |
| T15 | The repository | The secret scan runs | It finds no secret, and the settings file holds names only | R21 |
| T16 | An address on the list that Google reports as not verified | It signs in | No person record, no session, one refusal recorded with that reason, and both changed lines show under the usual heading | R25, R27 |
| T17 | A refusal record 31 days old and one 29 days old | The daily job runs | The older one is gone and the newer one stays | R26 |
| T18 | The sign-in button | It is pressed | The request to Google asks for the basic profile and the email address, and nothing else | R2 |
| T19 | The refused screen | "Use another account" is pressed | The request to Google asks it to show the account chooser | R16 |
| T20 | A sign-in that succeeds over a secure connection | The session cookie is read | It is marked as closed to page scripts and as secure only | R17 |
| T21 | The sign-in settings as the app loads them | They are read | Usage reporting is off, and password sign-in is off | R1, R20 |
| T22 | A sign-in where the stand-in for Google gives a name and an address | The welcome and refused screens are shown | They show that name and that address, and the page source holds no fixed name or address | R24 |
| T23 | A signed-in person whose address the owner then removes | They open Home, then try to sign in again | They are sent to the sign-in screen, then refused. Their record and their household's records are still there | R30, R31 |
| T24 | The command that adds an address | It is run with a test address and a new household | The address is on the list, and the household exists with no name | R29 |
| T25 | The repository | It is searched for email addresses | Only plain test addresses are found | R32 |
| T26 | A refusal record 31 days old | The daily job is asked to run without its secret, with a wrong one, with the setting missing, then with the right one | The first three requests are refused and the record stays. The last one removes it | R34 |

Two requirements have no test of their own. R23 is checked with R22 in T14. R33 is a fact about the first list, which the owner sets by running the command once.

## 5. Access rules

| Who | May | May not |
|---|---|---|
| Anyone | Open the sign-in screen | Open any other page |
| A person on the invitation list | Sign in, and read and change the households they belong to | Read or change any other household |
| A person not on the list | See the refused screen and try another account | Hold a session |
| The administrator | Add and remove addresses on the invitation list, and read the record of refused sign-ins | See another household's savings or goals through the app |

- The administrator is the owner. In the first version this is not a role inside the app. The owner acts through commands run with the database owner's account, which only the owner holds.
- The app therefore has no administrator screen and no administrator setting. Nobody who signs in can reach the invitation list or the refusal record.
- When a screen for the list is designed, it comes with its own rule for how the app knows the administrator.
- The database refuses a row whose household the signed-in person does not belong to. The app's rules sit on top of that, not in place of it.
- The app's database account cannot switch those rules off.
- The session, account and verification tables are read by the sign-in code only. No screen shows them.

## 6. Data model

The Database design record drew nine tables. Sign-in uses three of them. The library adds three more, and the record of refused sign-ins becomes a table of its own.

### Tables from the Database record

| Table | Use here | Change from the design record |
|---|---|---|
| `people` | The library's table of people, renamed to this | Three columns are added, and one moves. See below |
| `invitations` | The list checked at every sign-in | None |
| `household_members` | A row is added on a person's first sign-in | None |

`people` as specified:

| Column | Holds | Note |
|---|---|---|
| `id` | The person's identifier | Made by the database |
| `name` | The name Google gave | Updated at each sign-in |
| `email` | The email address Google gave | Unique |
| `email_verified` | Whether Google says the address is verified | Added. The library requires it |
| `last_signed_in_at` | The time of the last sign-in | From the design record |
| `created_at`, `updated_at` | When the row was made and last changed | Added. The library requires them |

The Google account identifier moves out of `people` and into the linked accounts table below. That is where the library keeps it.

### Tables added for sign-in

The first three come from the library, and their columns were read from version 1.7.31. The fourth is the record of refused sign-ins named in the Database design record.

| Table | Holds | Columns |
|---|---|---|
| `sessions` | One row for each signed-in session | Identifier, person, a random token, when it ends, when it was made and last changed |
| `linked_accounts` | Which Google account belongs to which person | Identifier, person, the provider name, the Google account identifier, when it was made and last changed |
| `verifications` | Short-lived values used while Google answers | Identifier, a name, a value, when it ends, when it was made and last changed |
| `refused_sign_ins` | The record of refusals | Identifier, the address, the time, the reason. A row is removed after 30 days |

Two points about the library's own columns:

- `linked_accounts` also has columns for Google's tokens and for a password. They stay empty, by R1 and R18.
- `sessions` also has columns for the visitor's network address and browser description. They stay empty, by R28.

All four tables are made by the versioned script that makes the other tables. None belongs to a household, and none is readable from a household's screens.

### Found in the build

The build on December 22, 2026, needed four things this part did not list. They are recorded here so the page matches what was built.

- A `households` table, which the invitation list points to. It is one of the nine tables on the Database record.
- A `schema_versions` table, which records the versioned scripts already applied.
- Three more library columns on `linked_accounts`: two token end times and the permissions Google granted. They stay empty too.
- Rules in the database that refuse a session or a linked account holding a token, a password, a network address or a browser description.

One limit is stated plainly. The household rules cover households and who belongs to them. The `people` table is readable by the app's account without those rules, because sign-in must find a person by address.

## 7. Settings

The names are listed here. No value is written in the repository.

| Name | What it is |
|---|---|
| `DATABASE_URL` | Where the database is |
| `GOOGLE_CLIENT_ID` | The identifier Google gives the app |
| `GOOGLE_CLIENT_SECRET` | The secret Google gives the app |
| `BETTER_AUTH_SECRET` | The secret that signs the session cookie |
| `BETTER_AUTH_URL` | The address of the site |
| `CRON_SECRET` | The secret the hosting provider sends when it runs the daily job |

The owner creates the Google credentials. Sign-in cannot be tried against the real Google until then. The tests do not need them.

Two database accounts exist: the owner's, which makes the tables and runs the invitation commands, and the app's, which works under the household rules. `DATABASE_URL` names the app's account on the hosted site. The owner sets it to their own account only in a terminal, for the length of one command.

Test addresses end in `.example`, which the file check allows.

## 8. Outside this specification

- The privacy notice. It is published before the first invited person signs in, and it is a step of the release.
- A screen for the administrator to manage the invitation list. The first version uses commands, by R29 and R30.
- Exporting and deleting a person's records. These wait for the Settings page.

## 9. Steps to finish Specification

| Step | State |
|---|---|
| Requirements written | Done December 22, 2026, in part 3 |
| Acceptance tests described in words | Done December 22, 2026, in part 4 |
| Access rules written | Done December 22, 2026, in part 5 |
| Data model written | Done December 22, 2026, in part 6 |
| Owner approves the specification | Done December 22, 2026 |

## 10. How it got here

1. A first version was written with 24 requirements and 15 tests.
2. A first reading found five gaps: unverified addresses, how long refusals are kept, who the administrator is, five requirements without a test, and how Google's tokens are kept out.
3. The second version closed them, with 33 requirements and 25 tests. The owner approved it.
4. The refused screen for an unconfirmed address gained a next step, so the person is told what to do.
5. The daily job was locked on December 22, 2026, by the owner's decision. The page now has 34 requirements, 26 tests and six settings.
6. Sign-in was built to this page the same day. Part 6 and part 7 gained what the build found.

Options considered, with the one chosen:

| No. | Question | Options | Chosen |
|---|---|---|---|
| Q24 | Which sign-in library? | a. Better Auth. b. Auth.js version 5. c. Code written for Fledge alone. | a |
| Q25 | How long may a session go unused before it ends? | a. 7 days. b. 30 days. | a |
| Q26 | How are addresses added to the invitation list in the first version? | a. By a command the owner runs, with a screen designed in a later sprint. b. Design a screen for it first. | a |
| Q27 | Is the network address and browser description kept with each session? | a. No. b. Yes, to show where a person is signed in later. | a |
| Q28 | What happens when an address is taken off the invitation list? | a. The person can no longer sign in, and their open sessions end. b. People who have already signed in keep their access. | a |
| Q29 | How long is a refusal record kept? | a. 30 days. b. 90 days. c. Not kept at all. | a |
| Q30 | Is the changed line accepted on the refused screen for an unverified address? | a. Yes. b. No, show the usual screen. | a |
| Q37 | Is the daily job's address locked? | a. Lock it with a sixth setting. b. Leave it open. | a |
