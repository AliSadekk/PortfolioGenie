# Deploying the Edge Functions (owner: alaa)

Covers `github-import` (C), `ai-enhance` and `ai-about` (D). Run every command from the repository root.

## 1. One-time setup

```bash
npx supabase login                               # opens the browser, stores an access token locally
npx supabase link --project-ref <project-ref>    # ref = the part before .supabase.co in VITE_SUPABASE_URL
```

## 2. Database tables

The functions need `portfolios`, `github_cache` and `ai_usage`.

> `supabase db push` only applies files named `<timestamp>_<name>.sql`. Our files (`portfolios.sql`, `002_rls.sql`, …)
> do not match, so the CLI skips them. Until they are renamed (see bug list), run them by hand in
> **Dashboard → SQL Editor**, in this order:

1. `supabase/migrations/portfolios.sql`
2. `supabase/migrations/002_rls.sql`
3. `supabase/migrations/github_cache.sql`
4. `supabase/migrations/ai_usage.sql`

Check: **Table Editor** lists the three tables and each shows "RLS enabled".

## 3. Secrets

```bash
npx supabase secrets set GITHUB_TOKEN=<fine-grained token: public repositories, read-only>
npx supabase secrets set AI_API_KEY=<Google AI Studio (Gemini) API key>
npx supabase secrets list        # shows names and hashes only, never the values
```

- `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically. Do not set them.
- Never commit a secret, paste it in chat, or put it in a `VITE_` variable (those end up in the browser bundle).

## 4. Deploy

```bash
npx supabase functions deploy github-import
npx supabase functions deploy ai-enhance
npx supabase functions deploy ai-about
```

Do **not** pass `--no-verify-jwt`: anonymous callers must get 401.
Check: **Dashboard → Edge Functions** lists all three with status "Active".

## 5. Verify (test cases C-19 … C-25 and AI smoke tests)

Use a normal test account (create one on the app's Register page). PowerShell:

```powershell
$env:SUPABASE_URL="https://<ref>.supabase.co"
$env:SUPABASE_ANON_KEY="<anon key>"
$env:TEST_EMAIL="<test account email>"
$env:TEST_PASSWORD="<test account password>"
$env:SUPABASE_SERVICE_ROLE_KEY="<optional: lets C-24 read github_cache.fetched_at>"
node scripts/test-deployed-functions.mjs
```

The script prints a Markdown table; paste the rows into `docs/tests/c-test-cases.md` and `docs/test-report.md`.
Exit code 0 = all passed.

**C-25 (rate limit)** needs the token removed, so run it last and restore the token afterwards:

```bash
npx supabase secrets unset GITHUB_TOKEN
node scripts/test-deployed-functions.mjs --rate-limit
npx supabase secrets set GITHUB_TOKEN=<token>
```

## 6. Logs

**Dashboard → Edge Functions → <name> → Logs**, or `npx supabase functions logs <name>`.
`github_cache read failed` warnings mean the cache table is missing; the function still answers from GitHub.

## 7. Frontend

Put the same URL and anon key in `.env` (local) and in the hosting provider's environment variables:

```text
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```
