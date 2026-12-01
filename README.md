# Superfuel Growth OS

Demo stack for a self-improving Amazon-seller acquisition system.

## Folders

| Path | Role |
| --- | --- |
| `frontend/` | Next.js desktop dashboard (5 tabs) |
| `backend/` | Hono API + Supabase/memory store + SQL migrations |
| `superfuel-growth-agent/` | Cursor Agent SDK agent (founding-marketer demo) |
| `docs/` | Problem discovery + flywheel research |

## Dashboard tabs

1. **Seller Base** — ICP, coverage, ranked prospects, self-improve
2. **Channels** — push/cut/hold/explore + add channel + trend suggestions
3. **Campaigns** — pain-led experiments, key I/O metrics, auto-design next
4. **Intent** — signal capture + convert exercise
5. **Conversion** — onboarding → activation → revenue funnel

## Local run

```bash
# API-only (optional)
npm run dev --prefix backend

# Dashboard (API routes embedded via Hono)
npm run dev --prefix frontend
# http://localhost:3000
```

## Supabase

1. Create a project at supabase.com
2. Run `backend/supabase/migrations/001_init.sql` in the SQL editor
3. Set env vars (see `frontend/.env.example` / `backend/.env.example`)
4. `POST /api/demo/reset` to seed tables

Without Supabase keys the app uses an in-memory demo store (works for Vercel preview demos).

## Vercel

Deploy with Root Directory = `frontend`, and include files outside root so `../backend` resolves. Or deploy from repo root using `npm run build`.
