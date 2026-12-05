# PortfolioGenie Data Dictionary and ERD

## Authentication

PortfolioGenie uses Supabase Auth. `auth.users` owns the identity and provides `auth.uid()` to RLS policies.

## `public.portfolios`

| Column | Type | Constraints | Purpose |
|---|---|---|---|
| `id` | `uuid` | Primary key, default `gen_random_uuid()` | Portfolio identifier |
| `user_id` | `uuid` | Foreign key to `auth.users(id)`, default `auth.uid()` | Portfolio owner |
| `title` | `text` | Not null, default `Untitled` | Portfolio display title |
| `template` | `text` | Not null, default `template1` | Selected portfolio template |
| `data` | `jsonb` | Not null, default `{}` | Profile, skills, and projects |
| `created_at` | `timestamptz` | Not null, default `now()` | Creation time |
| `updated_at` | `timestamptz` | Not null, default `now()` | Last modification time |

## JSON data contract

```json
{
  "title": "Untitled",
  "template": "template1",
  "profile": {
    "fullName": "",
    "jobTitle": "",
    "bio": "",
    "email": "",
    "github": "",
    "linkedin": ""
  },
  "skills": [],
  "projects": []
}
```

## ERD

```text
auth.users
  1
  |
  | 0..*
public.portfolios
```

Deleting an auth user cascades deletion of that user's portfolios.

## RLS policies

The `portfolios` table enables RLS with separate select, insert, update, and delete policies that require `auth.uid() = user_id`.
