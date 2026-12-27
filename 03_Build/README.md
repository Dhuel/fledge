# 03 Build

A feature arrives here once its specification is approved. The Build stage writes each acceptance test before the code that passes it.

Each feature has one build record. It says what was built, which test covers which requirement, and what could not be tested and why.

The code itself is not kept in this folder. The app is in [`app`](../app/) and [`lib`](../lib/), the database scripts are in [`db`](../db/), and the tests are in [`tests`](../tests/).

| Feature | Build record | State |
|---|---|---|
| Sign-in screens | [sign-in.md](sign-in.md) | Built December 22, 2026. Reviewed, and approved by the owner on December 26, 2026 |
| Home on a first visit | [home-first-visit.md](home-first-visit.md) | Built December 22, 2026. Reviewed, and approved by the owner on December 26, 2026 |
| Entering your information | [information-entry.md](information-entry.md) | The forms behind steps 2 and 3 were built December 27, 2026, as the first of two parts. Reviewed, and approved by the owner the same day |
| Home once set up | [home-set-up.md](home-set-up.md) | Home once set up and its five forms were built December 27, 2026, as the second part. Reviewed, and approved by the owner the same day |
