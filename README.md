# HealthBud

Open, modular **wellness observation** toolkit: smartphone capture → signal features → personal baseline drift → optional PDF/email summaries. The web app uses a clear layout, large touch targets, optional voice guidance, and installs as a PWA — useful for anyone building a daily habit, not a specific age group.

## Monorepo

| Path | Role |
|------|------|
| `apps/web` | Next.js PWA — capture UI, dashboard, API routes |
| `packages/schemas` | JSON Schema + generated TS types |
| `packages/alerting` | react-pdf wellness observation PDF + Resend email helper |
| `packages/signals-tongue` | Tongue LAB + coating proxies |
| `packages/signals-voice` | Voice jitter/shimmer/HNR/MFCC (librosa) |
| `packages/signals-face-rppg` | rPPG stub (pyVHR upgrade path) |
| `packages/signals-sclera` | Sclera stub |
| `packages/drift-core` | Baseline + CUSUM/EWMA/z-score |
| `services/cv-api` | FastAPI aggregator for uploads |
| `infra/supabase` | SQL migrations (RLS) |
| `docs/` | BrainLift ingests, architecture, compliance |

## Quick start

```bash
pnpm install
pnpm --filter @healthbud/schemas generate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Data on your device

The web app saves **derived daily records** (numeric features from `/api/ingest`) in **browser local storage** so the dashboard can show trends without a backend. Optional Supabase sync can be wired later. Use **Clear saved check-ins** on the dashboard to remove that data.

## Python CV API

```bash
cd /Users/yash/HealthBud  # repo root
python3 -m venv .venv
source .venv/bin/activate
pip install -r services/cv-api/requirements-local.txt
uvicorn healthbud_cv_api.main:app --reload --port 8765
```

Set `CV_API_URL=http://localhost:8765` for `apps/web` (e.g. `.env.local`).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `CV_API_URL` | FastAPI ingest service (optional) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client (optional) |
| `RESEND_API_KEY` / `RESEND_FROM` | Email PDF via `/api/notify` |
| `CRON_SECRET` | Protect `/api/cron/weekly-digest` |

## Scripts

- `pnpm copy-lint` — blocks disallowed clinical phrasing in UI/alerting source
- `pnpm seed:demo` — writes `apps/web/demo-data/daily_records.demo.json`

## License

Apache-2.0 for original code unless noted (align third-party model licenses separately).
