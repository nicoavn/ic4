# Testing (Stage 6)

## Suites

| Command | Coverage |
| --- | --- |
| `npm test` | Vitest: engine, contracts, migrations structure, question bank, frontend session helpers |
| `npm run validate:questions` | 477-question bank structure / types / levels / metadata |
| `npm run validate:migrations` | Offline SQL/RLS/RPC assertions |
| `npm run test:e2e` | Playwright: landing, setup/run/exit/resume, privacy, auth error path, history/results/study (seeded), mobile landing |
| `npm run build` | `tsc -b` + Vite production build |

## Backend authz (manual / local Amplify)

With Docker + `aws amplifygen3 local run`:

```bash
aws amplifygen3 local backend seed
aws amplifygen3 local backend seed --file seeds/question-bank.sql
printf %s 'TestPass12' | aws amplifygen3 local backend user create --email tester@example.com
```

Then verify in app or via client: create attempt as user A, confirm user B cannot read it; submit answers return safe score fields only (no `correctOptionIds` / `explanation`).

## CI suggestion

Run `validate:migrations`, `validate:questions`, `npm test`, `npm run build`, and `npm run test:e2e` on PRs. Do not run `amplifygen3 deploy` in CI until org SCPs allow Gen 3.
