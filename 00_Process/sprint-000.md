# Sprint 000: Foundations

December 19 to December 21, 2026. Planned to January 1, 2027 and closed early, once every item was done.

**Goal:** get the repository up with a name and colors chosen, and make it safe to show in public.

## Review

All four items are done.

| Item | Result | Evidence |
|---|---|---|
| Choose the name and logo mark | Fledge, with the egg in the nest | [Name and logo record](https://dhuel.github.io/fledge/01_Design/brand/name-and-logo.html) |
| Choose the colors | Navy and purple (C9) | [Colors record](https://dhuel.github.io/fledge/01_Design/brand/colors.html) |
| Get the repository up, with every check passing on GitHub | Done on December 19 | The checks on the `main` branch |
| Confirm the repository is safe before it is made public | Done on December 19 | Secret scan of the full history; branch protection, secret scanning and private vulnerability reporting turned on |

### What was added beyond the plan

- A design hub with one record per decision.
- A stage gate that stops a feature skipping a step, and a process page built from its records.
- Sprint records, with a check on their dates and numbering.
- A published site for the design and process pages.

### What is not done

- The owner's approval step for the name and for the colors is still open in the Design stage.
- No trademark search has been run on the name. The owner chose to go ahead and change the name later if needed.
- The script that builds the design pages is kept outside this repository. It should move in, so the pages can always be rebuilt from here.

## Lessons

1. **Look at the existing product before drawing a new one.** The first mockups used a new look and were set aside. Reading the current app first would have saved a round.
2. **Search every name before showing it.** Ten of sixteen names were already used in finance. Two of the three favorites were among them.
3. **Record the reason at the moment of the decision.** The reason for the chosen mark had to be asked for afterwards. A record page now has a "why" line that is filled in when the choice is made.
4. **A hub should summarize and link.** One long page holding every option was hard to use. A short hub with one record per decision replaced it.
5. **Check color options against the status colors, not only for contrast.** Three of the first six pairs passed on contrast but collided with green, amber or red.
6. **Plan the public step as one sitting.** Branch protection, secret scanning, private vulnerability reporting and the published site were all refused while the repository was private. They were turned on together once it was public.
7. **A check that passes on a push is not proven for pull requests.** The secret scan failed on the first automatic pull request until its job was allowed to read pull requests.

## Carried into sprint 001

- Move the script that builds the design pages into the repository.
- The owner's approval steps for the name and the colors.
