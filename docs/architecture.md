# Architecture (Stage 0–1 stub)

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React + Vite + TypeScript (strict) + Tailwind CSS v4 + React Router |
| Validation / UI helpers | Zod, Lucide, shadcn/ui-style primitives (`components.json`) |
| Backend platform | **AWS Amplify Gen 3** (`aws amplifygen3`), not Gen 2 (`ampx` / `amplify.yml` primary) |
| Data | Managed PostgreSQL 17 + grants + **RLS** |
| Auth | Email/password (on by default for fullstack backends; Better Auth managed by Amplify) |
| Hosting | Amplify Hosting via `amplify.jsonc` deploy block + `spa_fallback` |

Official overview: [Core concepts](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-core-concepts.html), [Backend](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html), [Frameworks (Vite supported)](https://docs.aws.amazon.com/amplify/latest/userguide/frameworks.html).

## Monorepo layout (single package)

```text
src/                 React app (features, UI, thin adapters)
backend/             Assessment/auth modules — business logic stays out of components
migrations/          SQL migrations (tables, grants, RLS, seed)
scripts/             Content validators and ops scripts
tests/               Vitest unit + Playwright e2e scaffolding
docs/                Architecture and ops notes
amplify.jsonc        Gen 3 app config (version-controlled)
```

## Authoritative rules

1. **Backend is authoritative** for answers, scoring, progression, and mastery. Answer keys must never ship to the client.
2. **No LLM/AI** evaluation or generation. Study guide is derived from results + concept metadata.
3. **RLS + grants** enforce authz. Publishable key + backend URL are not secrets; policies are.
4. Prefer Amplify-native SQL functions / data API over extra Lambdas unless blocked.

## Planned data model (Stage 2+)

| Table | Visibility |
| --- | --- |
| `Concept` (groups / subconcepts metadata) | Public read as needed |
| `Question` | Public content only |
| `QuestionEvaluation` | Protected — no client SELECT |
| `AssessmentAttempt` | Owner-only via RLS |
| `AttemptAnswer` | Owner-only via RLS |

Evaluation metadata and correct answers stay server-side (SQL functions / protected schema or revoked grants).

## Authz sketch

- `anon` — minimal public reads if guest mode is added later; default path is authenticated.
- `authenticated` — own attempts/answers; public questions; never evaluation rows.
- `service_role` — server-side only (signed AWS requests); bypasses RLS for privileged ops if required.

Docs: [Secure your data (RLS)](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html).

## Client wiring

`src/lib/backend.ts` wraps `@aws-amplifygen3/backend-client-js` with `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` (Vite `envPrefix` includes `AMPLIFY_`). See fullstack tutorial: [Create a full-stack app](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-tutorial-fullstack.html).

## SPA routing

`amplify.jsonc` sets `"spa_fallback": "/index.html"` for React Router deep links. Do not use a `/*` rewrite. Re-add after `local init` / `local backend add` rewrites. Docs: [Redirects and rewrites](https://docs.aws.amazon.com/amplify/latest/userguide/redirects.html).

## Stage status

- Stage 0–1: scaffold + docs.
- Stage 2: schema/RLS/RPCs + auth config + curriculum seed (local only). See [database.md](./database.md).
- Stage 3: adaptive engine. Stage 4: 210-question bank — see [question-bank.md](./question-bank.md).
- Stage 5: product UI — see [frontend.md](./frontend.md). Stage 6: [testing.md](./testing.md), [known-issues.md](./known-issues.md).
- Do **not** run `aws amplifygen3 deploy` / `create` until AWS credentials are valid and free-tier provisioning is approved (see [cost-and-cli.md](./cost-and-cli.md)).
