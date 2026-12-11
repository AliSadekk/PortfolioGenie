# PortfolioGenie

PortfolioGenie is a web app for building a personal portfolio website and an ATS-friendly CV in one place. You fill in your profile, skills, projects and contacts in a step-by-step builder. You can import projects from your GitHub account or an existing CV, and AI can polish your text. Then you pick a template and download a finished site you can host anywhere.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Dependencies](#dependencies)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Backend setup (Supabase)](#backend-setup-supabase)
- [Available scripts](#available-scripts)
- [Testing](#testing)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Team](#team)

---

## Features

| Area | What it does |
|---|---|
| **Authentication** | Register, log in and log out with Supabase Auth. Protected routes for the dashboard, builder and CV maker. |
| **Dashboard** | Create, open, rename and delete portfolios. |
| **Portfolio builder** | Multi-step form (Profile → Skills → Projects → Contacts → Template → Export) with autosave and input validation. |
| **GitHub import** | Enter a GitHub username or profile link. Pick public repositories (forks excluded), edit them, and add them as projects. Results are cached for 15 minutes. |
| **CV import** | Upload a CV (`.pdf`, `.docx`, `.html`, `.txt`, `.md`). Its sections are extracted into the form. |
| **AI assistance** | Rewrite descriptions and generate an "About me" with Google Gemini, limited to 20 requests per user per day. |
| **Templates** | Three portfolio designs: *Editorial*, *Terminal* and *Minimal Modern*, with live preview. |
| **Export** | Download the portfolio as one self-contained HTML file or a ZIP (HTML + CSS + JS). |
| **ATS CV maker** | Single-column resume with a live completion score. Export as PDF (print) or DOCX. |
| **Offline / demo mode** | Without Supabase settings, the app stores data and demo accounts in browser local storage. |

### Security

- Row Level Security (RLS) on every table, so users can only read and write their own data.
- Edge Functions require a valid login (JWT). Anonymous requests get `401`.
- API keys (GitHub, Gemini) stay on the server as Supabase secrets and never reach the browser.
- User content is escaped before it is written into exported HTML.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | [React 19](https://react.dev), [Vite 8](https://vite.dev), [React Router 7](https://reactrouter.com) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com), [Lucide](https://lucide.dev) icons |
| Backend | [Supabase](https://supabase.com): PostgreSQL, Auth, Row Level Security |
| Server functions | Supabase Edge Functions (Deno + TypeScript) |
| External APIs | GitHub REST API, Google Gemini API |
| Testing | Node.js built-in test runner (`node:test`) |
| Code quality | ESLint 10 with React Hooks rules |
| Hosting | Vercel (frontend), Supabase (backend) |

---

## Dependencies

### Runtime

| Package | Purpose |
|---|---|
| `react`, `react-dom` | UI library |
| `react-router-dom` | Client-side routing |
| `@supabase/supabase-js` | Auth, database and Edge Function calls |
| `tailwindcss`, `@tailwindcss/vite` | Styling |
| `lucide-react` | Icons |
| `jszip` | Builds the portfolio ZIP and the DOCX CV |
| `pdfjs-dist` | Reads text from uploaded PDF CVs |

### Development

| Package | Purpose |
|---|---|
| `vite`, `@vitejs/plugin-react` | Dev server and production build |
| `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals` | Linting |
| `@types/react`, `@types/react-dom` | Editor type hints |

---

## Project structure

```text
PortfolioGenie/
├── public/                  # Static files (favicon, icons)
├── src/
│   ├── pages/               # Home, Login, Register, Dashboard, Builder, CvMaker, NotFound
│   ├── builder/             # Builder steps and dialogs (GitHub import, CV import, AI review, export)
│   ├── components/          # Shared UI: Button, Input, EmptyState, Navbar, ProtectedRoute, ...
│   ├── hooks/               # useAuth, useBuilder (state + autosave)
│   ├── lib/                 # Supabase client and API helpers (portfolios, github, ai, cv parser)
│   ├── templates/           # Portfolio template renderers + sample data
│   ├── routes.jsx           # App routes
│   └── main.jsx             # Entry point
├── supabase/
│   ├── migrations/          # SQL: tables and RLS policies
│   └── functions/           # Edge Functions: github-import, ai-enhance, ai-about
├── scripts/                 # Tests for the deployed Edge Functions
├── docs/                    # Design, technical docs, test cases and reports
└── vercel.json              # SPA rewrites for Vercel
```

---

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 20 or newer (developed on Node 24) and npm
- *Optional, for the full backend:* a [Supabase](https://supabase.com) project, a GitHub token and a Google AI Studio API key

### 1. Clone and install

```bash
git clone https://github.com/AliSadekk/PortfolioGenie.git
cd PortfolioGenie
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in your Supabase URL and anon key (see [Environment variables](#environment-variables)).
To try the app without a backend, skip this step: it runs in local-storage demo mode.

### 3. Run

```bash
npm run dev
```

Open <http://localhost:5173>.

---

## Environment variables

### Frontend (`.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | For Supabase mode | Project URL, e.g. `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | For Supabase mode | Public anon key (safe in the browser, protected by RLS) |

### Edge Function secrets (set with `supabase secrets set`)

| Secret | Used by | Description |
|---|---|---|
| `GITHUB_TOKEN` | `github-import` | Fine-grained, read-only token. Raises the GitHub rate limit. |
| `AI_API_KEY` | `ai-enhance`, `ai-about` | Google AI Studio (Gemini) API key |
| `AI_MODEL` | `ai-enhance` | *Optional.* Overrides the default Gemini model |

> Never put a secret in a `VITE_` variable, because those are bundled into the browser code. Never commit `.env`.

---

## Backend setup (Supabase)

1. **Link the project**
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   ```
2. **Create the tables.** In *Dashboard → SQL Editor*, run these files in order:
   `portfolios.sql` → `002_rls.sql` → `github_cache.sql` → `ai_usage.sql` (in `supabase/migrations/`).
3. **Set the secrets**
   ```bash
   npx supabase secrets set GITHUB_TOKEN=<token> AI_API_KEY=<key>
   ```
4. **Deploy the functions.** Keep JWT verification on, so don't pass `--no-verify-jwt`:
   ```bash
   npx supabase functions deploy github-import
   npx supabase functions deploy ai-enhance
   npx supabase functions deploy ai-about
   ```

Full guide with verification steps: [docs/technical/deploy-edge-functions.md](docs/technical/deploy-edge-functions.md).

---

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests |

---

## Testing

```bash
npm test                                   # GitHub import logic (unit tests)
node --test src/lib/cvParser.test.mjs      # CV parser (unit tests)
npm run lint && npm run build              # Static checks + build
```

Integration tests against the **deployed** Edge Functions (auth, validation, caching, rate limits, AI):

```powershell
$env:SUPABASE_URL="https://<ref>.supabase.co"
$env:SUPABASE_ANON_KEY="<anon key>"
$env:TEST_EMAIL="<test account email>"
$env:TEST_PASSWORD="<test account password>"
node scripts/test-deployed-functions.mjs
```

Test cases and results: [docs/tests/](docs/tests/) and [docs/test-report.md](docs/test-report.md).

---

## Deployment

- **Frontend (Vercel):** import the repository, keep the default Vite settings (build `npm run build`, output `dist`), and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables. `vercel.json` already rewrites all routes to `index.html`.
- **Backend (Supabase):** follow [Backend setup](#backend-setup-supabase).

---

## Documentation

| Document | Content |
|---|---|
| [docs/technical/data-dictionary.md](docs/technical/data-dictionary.md) | Database tables and fields |
| [docs/technical/github-import.md](docs/technical/github-import.md) | GitHub import: how it works |
| [docs/design/c-github-import.md](docs/design/c-github-import.md) | GitHub import: design |
| [docs/github-api-notes.md](docs/github-api-notes.md) | GitHub API notes and limits |
| [docs/technical/deploy-edge-functions.md](docs/technical/deploy-edge-functions.md) | Deploying and verifying Edge Functions |
| [docs/test-report.md](docs/test-report.md) | Test plan and results |
| [docs/bug-reports-draft.md](docs/bug-reports-draft.md) | Known bugs |
| [docs/demo-video-script.md](docs/demo-video-script.md) | Demo walkthrough |

---