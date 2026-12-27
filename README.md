# Fledge

See your household's money in one place: what you spend, what you own, and how close you are to your goals. Every number shows its source, so you can verify it yourself.

## About

Fledge began as a private app for managing one household's finances. This repository is the public version: the same idea, rebuilt from the start to be simpler and smoother to use.

It holds no financial records, by design. Fledge never shows invented figures: your data is what you enter, kept in the database and never in this repository.

## Status

Most of Fledge is in the design stage. Sign-in is built and tested against a stand-in for Google, and it waits for review. No hosted copy is open yet. The table shows each part of the first version, the stage it is in, and how many of that stage's steps are complete.

<!-- status:start -->
| Area | Stage | Progress |
|---|---|---|
| Name and logo | Design | All 7 steps complete |
| Colors | Design | All 7 steps complete |
| Logo usage | Design | All 7 steps complete |
| Database | Design | All 7 steps complete |
| Services | Design | All 7 steps complete |
| Sign-in screens | Review | 3 of 4 steps complete |
| Home on a first visit | Review | 3 of 4 steps complete |
| Entering your information | Build | 2 of 3 steps complete |
| Home once set up | Build | 2 of 3 steps complete |
| Home with everything entered | Design | 3 of 7 steps complete |
| An address that leads nowhere | Design | 4 of 7 steps complete |
<!-- status:end -->

The first version covers savings and goals. Spending and holdings come later.

The table is built from [the process records](00_Process/), and a check stops a commit when the two differ.

## What to expect

- Fledge keeps your records and supports your decisions. It will not place trades, and the first version will not connect to a bank or brokerage. It covers savings and goals.
- You will see only your own household's information.
- Every figure you see is one you entered. Fledge has no sample household and shows no invented numbers.

## How it is built

Five principles shape how Fledge is built.

**Designed before it is built.** Every screen starts as a mockup and is agreed before a line of code is written. The options considered and the reason for each choice stay on record.

**Planned end to end.** Each feature is defined up front: the standards it must meet, who can see and change it, and how its data is stored.

**Tested first.** Fledge follows test-driven development. Each test is written before the code, so every feature arrives with proof that it works.

**Reviewed before release.** AI coding agents (Claude and Codex) write the code. A second agent that did not write it reviews the work, and automated checks stop anything that fails. The project owner then reviews and approves every release.

**Written to be understood.** Fledge uses clear, everyday language. Where a financial term is needed, a built-in glossary will explain it in plain words.

## How this repository is organized

Work moves through stages, and each stage has its own numbered folder. The numbers put the folders in the order the work happens, so you can read the project from top to bottom and see how far each feature has come.

| Folder | Stage | What it holds |
|---|---|---|
| [`00_Process`](00_Process/) | All stages | The stages, the steps each one requires, and a page showing where every feature stands |
| [`01_Design`](01_Design/) | Design | The design hub and one record per decision: mockups, the options considered, and the reason for each choice |
| [`02_Specification`](02_Specification/) | Specification | Requirements, acceptance tests in words, access rules and the data model. The first one is sign-in |
| [`03_Build`](03_Build/) | Build | The build record for each feature: tests written first, then the code that passes them. The first one is sign-in |
| [`04_Review`](04_Review/) | Review | The second review, and the built screen checked against its mockup. The first one is sign-in |
| `05_Release` | Release | Not started yet. Release notes and the release checklist |
| `06_Learn` | Learn | Not started yet. What each feature taught, fed back into Design |
| [`app`](app/) | Build | The app, in the place Next.js expects it. So far it is the sign-in screens and a Home page that shows who is signed in |
| [`lib`](lib/) | Build | The app's code that is not a screen: sign-in, sessions and the household rules |
| [`db`](db/) | Build | The versioned scripts that make the database tables |
| [`scripts`](scripts/) | All stages | The checks that run before each commit, the stage gate, and the owner's commands for the database and the invitation list |
| [`tests`](tests/) | Build | The tests, written before the code they cover |
| [`.github`](.github/) | Review and Release | The automated checks on GitHub, the issue forms and the pull request checklist |
| [`docs`](docs/) | All stages | The writing checklist, and the list of settings a running copy needs |

A feature moves to the next stage only when every step of its current stage is marked complete. A check enforces this before each commit, so a stage cannot be skipped. A stage marked "Not started yet" gets its folder when the first feature reaches it.

## Design and process

Every design decision is recorded with its mockups, the options considered and the reason for the choice. Each page below opens in the browser.

| Page | What it shows |
|---|---|
| [Design hub](https://dhuel.github.io/fledge/01_Design/) | A summary of every design decision, with what is waiting on an answer |
| [Name and logo mark](https://dhuel.github.io/fledge/01_Design/brand/name-and-logo.html) | The 16 names considered, the marks drawn for each, and why Fledge was chosen |
| [Colors](https://dhuel.github.io/fledge/01_Design/brand/colors.html) | The nine color pairs considered, why navy and purple was chosen, and the contrast standards |
| [Logo usage](https://dhuel.github.io/fledge/01_Design/brand/logo-usage.html) | How the logo is drawn, sized and placed, and which file goes where |
| [Database](https://dhuel.github.io/fledge/01_Design/foundations/database.html) | Why hosted Postgres on Neon, and the providers compared |
| [Services](https://dhuel.github.io/fledge/01_Design/foundations/services.html) | Why Next.js on Vercel, and how the app is run |
| [Sign-in screens](https://dhuel.github.io/fledge/01_Design/screens/1-sign-in.html) | Sign in with Google, and the four screens it needs |
| [Home on a first visit](https://dhuel.github.io/fledge/01_Design/screens/2-home-first-visit.html) | The setup screen a new person sees, and its three setup steps |
| [Entering your information](https://dhuel.github.io/fledge/01_Design/screens/3-information-entry.html) | What a household, a saving and a goal need to collect |
| [Home once set up](https://dhuel.github.io/fledge/01_Design/screens/4-home-set-up.html) | What the Home page shows once savings and goals exist |
| [Home with everything entered](https://dhuel.github.io/fledge/01_Design/screens/5-home-filled.html) | Home with several savings and goals. Parked until after the first build |
| [Home on a first visit: options](https://dhuel.github.io/fledge/01_Design/screens/home-first-visit-options.html) | Three drawings of the first-visit Home to choose from. For review |
| [Development stages and folders](https://dhuel.github.io/fledge/01_Design/process/stages-and-folders.html) | Why the work runs in six stages |
| [Two-week sprints](https://dhuel.github.io/fledge/01_Design/process/sprints.html) | How the work is planned and reviewed |
| [License and what stays private](https://dhuel.github.io/fledge/01_Design/process/license.html) | Why the MIT license, what it covers and what it leaves out |
| [How design work is done](https://dhuel.github.io/fledge/01_Design/process/working-rules.html) | The rules every design record follows |
| [Process: where everything stands](https://dhuel.github.io/fledge/00_Process/) | Each feature, its stage, and the steps still open |

The pages are rebuilt from [`01_Design`](01_Design/) and [`00_Process`](00_Process/) each time those folders change.

## Engineering practices in this repository

| Practice | Where to find it |
|---|---|
| Tests written first, and run on every commit and every push | `tests/`, `.githooks/pre-commit`, `.github/workflows/ci.yml` |
| The app type checked, linted, built and tested before every commit and every push | `app/`, `tests/app/`, `package.json` |
| Sign-in tested end to end with a stand-in for Google and a throwaway database, so no test uses a real account | `tests/helpers/`, `tests/app/sign-in.test.mjs` |
| Each household's rows kept apart by rules inside the database, and tested there | `db/versions/`, `tests/sign-in.test.mjs` |
| Settings listed in one place, with names only and no values | [the settings list](docs/SETTINGS.md), `.env.example` |
| Checks that keep secrets, personal details and data files out | `scripts/check-files.mjs` |
| A secret scan of the full history on every push | `.github/workflows/ci.yml` |
| A stage gate that stops a feature moving on with steps still open | `scripts/stages.mjs`, [`00_Process`](00_Process/) |
| Wording checked for clarity before every commit | `scripts/check-text.mjs`, [the writing checklist](docs/WRITING.md) |
| A README status table built from the records, and checked before every commit | `scripts/readme-status.mjs` |
| Design pages built by a script, and checked against it before every commit | `scripts/design/`, [`01_Design`](01_Design/) |
| Design pages opened at desktop and phone widths, and stopped if one scrolls sideways | `scripts/check-widths.mjs` |
| Design pages checked for described drawings, correct contrast figures, a way out of every screen, and every opened screen shown or named | `scripts/check-design.mjs`, [the design standards](https://dhuel.github.io/fledge/01_Design/process/working-rules.html#standards) |
| Issue forms and a pull request checklist | `.github/` |
| Automatic dependency updates | `.github/dependabot.yml` |
| How to work on the project, and how to report a security problem | [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) |

## License

Fledge is open source under the [MIT License](LICENSE). You may use, copy, change and share the code and the design records, as long as the copyright notice and the license text stay with them.

The license does not cover the Fledge name or the logo mark.
