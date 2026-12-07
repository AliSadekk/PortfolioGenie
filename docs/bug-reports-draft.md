# Bug reports: drafts to file as GitHub Issues (alaa)

Found by reading the code and running `npm test`, `npm run lint` and `npm run build` on 2026-12-05.
Each one becomes a GitHub Issue (template: `.github/ISSUE_TEMPLATE/bug_report.md`), then goes into `docs/test-report.md` section 5.

| # | Title | Severity | Owner | Found by |
|---|---|---|---|---|
| 1 | `ai-about` is a copy of `ai-enhance` | high | AliSadekk | code review |
| 2 | AI functions call the retired `gemini-1.5-flash` model | high | AliSadekk | code review |
| 3 | 20 requests/day AI limit not implemented (`ai_usage` unused) | medium | AliSadekk | code review |
| 4 | Migrations are skipped by `supabase db push` (file names) | medium | Marina | deploy prep |
| 5 | `ai-enhance` returns the original text as a "suggestion" when the AI returns nothing | low | AliSadekk | code review |
| 6 | jszip code-splitting has no effect (build warning) | low | a7med-eng777 | `npm run build` |

---

### 1. `ai-about` is a copy of `ai-enhance` (high)

**Steps:** open `supabase/functions/ai-about/index.ts`.
**Expected:** reads profile, skills and projects; returns an About Me paragraph.
**Actual:** the file is identical to `ai-enhance/index.ts` (its header even says `ai-enhance`). It requires `description`
and rewrites a project description, so "Generate About Me" returns 400 `BAD_REQUEST` or unrelated text.

### 2. AI functions call the retired `gemini-1.5-flash` model (high)

**Steps:** deploy `ai-enhance` with a valid `AI_API_KEY`, call it.
**Expected:** 200 `{ suggestion }`.
**Actual:** Google has retired the Gemini 1.5 models, so the provider returns an error and the function always answers
502 `AI_FAILED`. Fix: use a current model (e.g. `gemini-2.5-flash`), ideally read from an `AI_MODEL` secret.
Also, the API key is sent in the URL query (`?key=`); the `x-goog-api-key` header keeps it out of logs.

### 3. AI daily limit not implemented (medium)

**Expected (task list):** max 20 AI requests per user per day, tracked in `ai_usage`, error `LIMIT_REACHED`.
**Actual:** neither function reads or writes `ai_usage`; there is no `LIMIT_REACHED` path. The functions also never
read the user id from the JWT, which the limit needs.

### 4. Migrations are skipped by `supabase db push` (medium)

**Steps:** `npx supabase db push` on a linked project.
**Expected:** tables `portfolios`, `github_cache`, `ai_usage` and the RLS policies are created.
**Actual:** the CLI only applies files named `<timestamp>_<name>.sql`; `portfolios.sql`, `002_rls.sql`,
`github_cache.sql`, `ai_usage.sql` are skipped. Workaround: run them in the SQL Editor
(`docs/technical/deploy-edge-functions.md`). Fix: rename, e.g. `20261101000001_portfolios.sql`,
`20261101000002_rls.sql`, `20261101000003_github_cache.sql`, `20261101000004_ai_usage.sql`.

### 5. Empty AI answer is shown as a suggestion (low)

**Where:** `ai-enhance/index.ts`, `... ?.text?.trim() || safeDescription`.
**Actual:** if the provider returns no text (e.g. safety block), the user gets their own text back as an "AI
suggestion" with status 200. **Expected:** `AI_FAILED` so the dialog shows an error.

### 6. jszip code-splitting has no effect (low)

**Steps:** `npm run build`.
**Actual:** `[INEFFECTIVE_DYNAMIC_IMPORT] jszip is dynamically imported by src/builder/ExportStep.jsx but also
statically imported by src/pages/CvMaker.jsx`, so jszip ships in the main bundle (also a > 500 kB chunk warning).
**Fix:** use `await import('jszip')` in `CvMaker.jsx` too.
