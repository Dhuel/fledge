# Sign-in: build record

| | |
|---|---|
| Feature | Sign-in screens |
| Specification | [sign-in.md](../02_Specification/sign-in.md), approved December 22, 2026 |
| State | Tests written first. The code is not written yet |

The acceptance tests in part 4 of the specification are written as tests the computer runs. Each one is marked as not done yet, so the history shows that the tests came before the code.

| Tests | Where |
|---|---|
| The database rules, the settings, the cookie and the owner's commands | `tests/sign-in.test.mjs` |
| Whole sign-ins through the built app | `tests/app/sign-in.test.mjs` |
| The screens, opened in a browser at 1440 and 390 pixels | `tests/app/screens.test.mjs` |

The tests use a stand-in for Google and a throwaway database that runs on the computer running them. No test reaches Google or a hosted database.
