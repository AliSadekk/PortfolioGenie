# PortfolioGenie

PortfolioGenie is a React and Vite application for building portfolios and ATS-friendly CVs.

## Setup

```bash
npm install
npm run dev
```

For Supabase mode, create `.env` with:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Apply the SQL migrations in order, deploy the Edge Functions, and set the GitHub token secret:

```bash
supabase db push
supabase functions deploy github-import
supabase secrets set GITHUB_TOKEN=<fine-grained-public-repo-token>
```

Without Supabase environment variables, the app uses browser local storage for portfolios and demo authentication.

## Checks

```bash
npm run lint
npm run build
npm test
```
