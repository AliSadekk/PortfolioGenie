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

Create the tables, set the secrets and deploy the Edge Functions (`github-import`, `ai-enhance`, `ai-about`).
Full steps and the post-deploy test script: [docs/technical/deploy-edge-functions.md](docs/technical/deploy-edge-functions.md).

Without Supabase environment variables, the app uses browser local storage for portfolios and demo authentication.

## Checks

```bash
npm run lint
npm run build
npm test
```
