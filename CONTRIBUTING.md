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

## Set up

Fledge needs Node.js 22 or later, and Python 3 for the script that builds the design pages, and Chrome, Chromium or Edge for the check that opens them. After cloning, turn the checks on once:

```
npm run hooks
```

Run everything by hand at any time:

```
npm run check
```

## What the checks do

| Check | What it stops |
|---|---|
| File check | Secrets, personal folder paths, email addresses, data files and files over 1 MB |
| Wording check | Long sentences, filler words, unfinished text and mixed spelling |
| Stage check | A feature moving to the next stage with steps still open |
| README check | A status table in the README that no longer matches the records |
| Build check | A design page that was edited by hand, or that no longer matches the script that builds it |
| Design check | A drawing with no text description, or a contrast figure that does not match its two colors |
| Width check | A design page that scrolls sideways at desktop or phone width |
| Tests | Any change that breaks a tested rule |

The same checks run on GitHub for every push and pull request, along with a secret scan of the full history.
