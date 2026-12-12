# System Design Assessment

Adaptive System Design self-assessment MVP: React/Vite front end with **AWS Amplify Gen 3** (PostgreSQL + RLS), a 210-question bank (later), server-side evaluation, study recommendations, and auth/history.

## Status

**Stage 4 (this branch):** 210-question bank + evaluation seed + validator. Built on Stages 0–3 from PR #1. No cloud deploy. Product UI (Stage 5) continues on the scaffold PR.

## Quick start (frontend)

```bash
nvm use 24   # Node 24+
npm ci
npm run dev
```

## Fullstack local

Requires Docker and AWS CLI ≥ 2.43 (`aws amplifygen3 help`).

```bash
aws amplifygen3 local run
# in another terminal after first boot:
aws amplifygen3 local backend seed
```

See [docs/local-development.md](docs/local-development.md), [docs/database.md](docs/database.md), and [docs/cost-and-cli.md](docs/cost-and-cli.md).

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright smoke |
| `npm run amplify:local` | `aws amplifygen3 local run` |

## Docs

- [Architecture](docs/architecture.md)
- [Cost & CLI verification](docs/cost-and-cli.md)
- [Local development](docs/local-development.md)
- [Deployment stub](docs/deployment.md)
- [Database stub](docs/database.md)
- [Assessment engine stub](docs/assessment-engine.md)
