# PortfolioGenie: test plan and test report

Owner: member C. Every member keeps `docs/tests/<letter>-test-cases.md`; this file collects them.
**Only real, observed results go here.** Counts are filled in from the members' files, not estimated.

## 1. Test plan

### What is tested

| Area | Owner | Cases file |
|---|---|---|
| Auth, dashboard, RLS, ZIP export | A | `docs/tests/a-test-cases.md` |
| Builder, autosave, portfolios API | B | `docs/tests/b-test-cases.md` |
| GitHub import | C | `docs/tests/c-test-cases.md` |
| AI functions and review dialog | D | `docs/tests/d-test-cases.md` |
| Templates, preview, escaping | E | `docs/tests/e-test-cases.md` |

### How

- Manual tests by following each member's steps, recorded in the shared table (section 2).
- Unit scripts where they exist (for example `node --test supabase/functions/github-import/github.test.mjs`).
- One full end-to-end run (section 3) and the failure simulations (section 4).
- Each bug becomes a GitHub Issue (section 5).

### Where

| Browser | Version | Device / OS | Screen widths |
|---|---|---|---|
| Chrome | latest | Windows desktop | 1440, 1024, 375 (DevTools) |
| Firefox | latest | Windows desktop | 1440, 1024, 375 (DevTools) |

## 2. Shared test-case template

Every member uses exactly this table (CONVENTIONS section 16). ID = letter + number, e.g. `A-01`.
Status is `Pass`, `Fail` or `Not run`.

| ID | Feature | Steps | Expected result | Actual result | Status | Tester | Date |
|---|---|---|---|---|---|---|---|

## 3. End-to-end journey

Run once in Chrome and once in Firefox. Record the result of each step.

| # | Step | Chrome | Firefox | Notes |
|---|---|---|---|---|
| 1 | Create account, sign in | | | |
| 2 | New portfolio, fill Profile, Contacts, Skills | | | |
| 3 | Projects → Import from GitHub, add 2 repos | | | |
| 4 | Improve with AI on one project, Accept | | | |
| 5 | Generate About Me, Edit then accept | | | |
| 6 | Choose a template, check Desktop and Mobile preview | | | |
| 7 | Download ZIP | | | |
| 8 | Unzip, open `index.html` with the network off | | | |

## 4. Failure simulations

| # | Simulation | How | Expected | Result |
|---|---|---|---|---|
| F-1 | GitHub username does not exist | Import `this-user-should-not-exist-pg-123456` | "No GitHub user with that name…" + Retry | |
| F-2 | Invalid link | Import `https://gitlab.com/x` | Error under the field, no request | |
| F-3 | GitHub rate limit | Unset `GITHUB_TOKEN`, import 61+ different usernames within an hour | "GitHub is limiting requests…" | |
| F-4 | Network off during import | DevTools → Network → Offline, then import | "Could not connect…" + Retry; editing still works | |
| F-5 | AI failure | Agreed with D: | Original text kept, error shown | |
| F-6 | Another account's data | Sign in as user 2, open `/builder/<user 1 portfolio id>`; also query `portfolios` with user 2's JWT | Not found / empty, no data shown | |

## 5. Bugs

GitHub Issues with label `bug`, a severity label (`high`, `medium`, `low`), steps to reproduce, and an owner.
Each fixed bug is retested before it is closed.

| Issue | Title | Severity | Owner | Status | Retested |
|---|---|---|---|---|---|

## 6. Results (fill in from real data)

| Member | Cases | Pass | Fail | Not run |
|---|---|---|---|---|
| A | 12 | 0 | 0 | 12 (marked "Pending") |
| B | 12 | 12 | 0 | 0 |
| C | 42 | 25 | 1 | 16 |
| D | file missing | | | |
| E | file missing | | | |
| **Total (A–C)** | 66 | 37 | 1 | 28 |

Counted from `docs/tests/*-test-cases.md` on 2026-12-05, before the deployed-function run.
C's 16 "Not run" rows (C-19 … C-34) are run with `scripts/test-deployed-functions.mjs` and in the browser after deploy
(`docs/technical/deploy-edge-functions.md`). Local checks on 2026-12-05: `npm test` 17/17 pass, `npm run lint` clean,
`npm run build` passes (with a jszip chunk warning, see bug draft 6).

| Bugs | High | Medium | Low |
|---|---|---|---|
| Opened | | | |
| Closed | | | |
| Still open | | | |

### Not tested (and why)

- Deployed functions, E2E journey and failure simulations F-1 … F-6: waiting for deploy to the team Supabase project.
- D and E: `docs/tests/d-test-cases.md` and `docs/tests/e-test-cases.md` not delivered yet.
- Bug drafts waiting to be filed as Issues: `docs/bug-reports-draft.md`.
