# Contributing

Thank you for your interest in Fledge. Fledge is open source under the [MIT License](LICENSE), so you are free to reuse it. The project is at the design stage, and code contributions are not being accepted for now. Bug reports and design ideas are welcome through the issue forms.

## How work is done here

1. **Design first.** A screen is agreed as a mockup before any code is written.
2. **Plan the whole feature.** List the standards it must meet, who may see and change it, and how its data is stored.
3. **Write the test first.** Commit the new test marked `todo`, so the history shows it came before the code and the checks still pass. Then write the code and remove the mark in the same commit.
4. **Check before every commit.** The hooks run by themselves once they are turned on. They are never skipped.
5. **Mark each step complete.** A feature moves to its next stage only when every step is marked. See [the process](00_Process/README.md).
6. **Keep the README current.** Its status table is rebuilt from the records with `npm run build:readme`. Read the other sections of the README against the change before each commit.
7. **Review.** A reviewer who did not write the code checks it, and the owner approves each release.
8. **Keep the repository tight.** No stray files, and each file sits in the folder for its purpose. A new file or folder at the top level gets a line on [the repository page](01_Design/repository.html), or the build stops.

## Set up

Fledge needs Node.js 22.18 or later, and Python 3 for the script that builds the design pages, and Chrome, Chromium or Edge for the check that opens them.

After cloning, install the app's packages. This needs a connection to the internet:

```
npm ci
```

Then turn the checks on once:

```
npm run hooks
```

Set a private GitHub address for your commits in this copy. Fledge is public, and a fresh copy takes your computer's own address unless you set one here:

```
git config user.email "<your private GitHub address>"
```

The address ends in `users.noreply.github.com`, and GitHub shows it in your email settings.

Run the app on your computer. It opens at `http://localhost:3000`:

```
npm run dev
```

The app needs five settings and a Postgres database before it will sign anyone in. They are in [the settings list](docs/SETTINGS.md).

The tests need neither. They start a throwaway Postgres database on your computer and use a stand-in for Google. The first `npm ci` fetches that database, which is about 110 MB.

Run everything by hand at any time:

```
npm run check
```

## What the checks do

| Check | What it stops |
|---|---|
| Author check | A commit made with a personal email address. It reads the address git would use next, and every commit not yet on GitHub |
| File check | Secrets, personal folder paths, email addresses, data files and files over 1 MB |
| Wording check | Long sentences, filler words, unfinished text and mixed spelling |
| Stage check | A feature moving to the next stage with steps still open |
| README check | A status table in the README that no longer matches the records |
| Build check | A design page that was edited by hand, or that no longer matches the script that builds it |
| Design check | A drawing with no text description, or a contrast figure that does not match its two colors. A drawn screen with no way out, or a button that opens a screen the page neither draws nor names |
| Gallery check | A built screen with no picture beside its drawing, a picture older than the app or its drawing, or a difference with no call |
| Width check | A design page that scrolls sideways at desktop or phone width |
| Tests | Any change that breaks a tested rule. The sign-in tests also start the throwaway database |
| Type check | App code that uses a value in a way its type does not allow |
| Lint | App code that breaks the rules Next.js sets for its apps |
| Build | An app that cannot be built for release. The build fetches the Inter typeface, so it needs a connection to the internet |
| App tests | A built page that no longer shows what its tests expect. Whole sign-ins run against the built app, and each screen is opened in a browser at 1440 and 390 pixels |

The same checks run on GitHub for every push and pull request, along with a secret scan of the full history.
