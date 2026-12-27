# Sign-in: review record

| | |
|---|---|
| Feature | Sign-in screens |
| Build record | [sign-in.md](../03_Build/sign-in.md) |
| Specification | [sign-in.md](../02_Specification/sign-in.md) |
| State | Approved by the owner on December 26, 2026. Every Review step is done |

Sign-in is not live. No hosted copy, hosted database or Google credentials exist yet.

## 1. Steps to finish Review

| Step | State |
|---|---|
| Reviewed by an agent that did not write it | Done December 22, 2026 |
| Built screen checked against the numbered mockup | Done December 26, 2026. See part 3 |
| Owner approves the build | Done December 26, 2026 |

## 2. What the second review did

The build was written by one agent in its own session. A different agent reviewed it.

| Check | Result |
|---|---|
| Every check, run again by the reviewer | Passed: 123 tests and 30 app tests, with 26 acceptance tests among them |
| The sign-in setup, read line by line | Usage reporting off, password sign-in off, Google the only provider |
| What is kept | Tokens, picture, network address and browser description are emptied before each save. The database refuses a row that holds them |
| The invitation check | Runs before a person is made and again as each session is made |
| Sign-in and sign-out | Sent as forms, and refused when they come from another site |
| The daily job | Refuses any request without its secret, and when the secret is not set |
| Secrets and addresses | None in the repository. Tests use made-up addresses |
| Four sign-ins, tried by hand | A first visit, a person joining a named household, a person not on the list, and an unconfirmed address each showed the right screen |

The four sign-ins used a stand-in for Google on the reviewer's computer. The stand-in is outside the app, which has no switch for it.

## 3. What is still open

- All five built screens were opened beside their drawings at 1440 and 390 pixels on December 26, 2026. The reviewer was an agent that did not write them. Each matches its drawing, with nothing clipped and no sideways scroll. The screens ran on the reviewer's computer with the stand-in for Google and made-up people.
- Nothing has run against the real Google or a hosted database.
- The owner tried the build on December 22, 2026, and said it may go ahead. That is recorded in the decisions ledger. The owner approved the build on December 26, 2026, which is recorded there too.

## 4. Points raised by the review

| Point | What happens |
|---|---|
| The daily job's address was open | Locked the same day, by the owner's decision |
| Every page view writes to the database to renew the session | Accepted at this size. Looked at again if the database is kept awake too much |
| The people table is not under the household rules | Stated on the Database record and in the specification |
| The test database is a large beta package | Accepted for now. It slows the install on each check run |
| The specification missed two tables and three columns | Corrected in part 6 of the specification |

## 5. The clean-up pass

The owner added a clean-up review before final approval on December 27, 2026. This build was approved before that, so the pass was run afterwards. It also covers the first-visit Home build.

| Looked for | Found | What was done |
|---|---|---|
| Files no screen or test uses | None | Nothing to do |
| Styles no screen uses | None | Nothing to do |
| Values shared with files that never use them | 23, across the app, its scripts and one test helper | Each is now kept inside its own file |
| Working files left in the repository | None | Nothing to do |

Nothing a person sees or does was changed. The full check passed afterwards, and all 25 gallery pictures were retaken, with the same result as before.
