# Architecture

```mermaid
flowchart LR
  PWA[apps/web PWA]
  API[Next.js API routes]
  CV[cv-api FastAPI]
  SIG[packages/signals-*]
  DRIFT[packages/drift-core]
  ALERT[packages/alerting]

  PWA --> API
  API --> CV
  CV --> SIG
  API --> DRIFT
  API --> ALERT
```

- **Contract:** `packages/schemas/daily_record.schema.json` — JSON Schema, TS via `pnpm schemas:generate`.
- **Drift:** Algorithmic (CUSUM, EWMA, z-score) in `healthbud-drift-core`; mirrored in `apps/web/src/lib/drift.ts` for dashboard demos.
- **CV service:** Optional `CV_API_URL`; without it, `/api/ingest` returns a structured mock for UI demos.
