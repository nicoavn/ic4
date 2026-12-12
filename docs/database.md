# Database

## Platform

Amplify Gen 3 managed **PostgreSQL 17** with a generated data API. Schema changes ship as SQL files under `migrations/`. Local seed data lives in root `seed.sql`.

Docs: [Tables and migrations](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html), [Secure your data](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html), [Call database functions](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api-rpc.html), [Local database](https://docs.aws.amazon.com/amplify/latest/userguide/backend-local-database.html).

## Schema (Stage 2)

| Object | Schema | Client access |
| --- | --- | --- |
| `concept` | `public` | `authenticated` SELECT (curriculum) |
| `question` | `public` | `authenticated` SELECT (public content only) |
| `question_evaluation` | **`private`** | **No** grants to `anon` / `authenticated` |
| `assessment_attempt` | `public` | Owner-only SELECT/INSERT/UPDATE via RLS |
| `attempt_answer` | `public` | Owner-only SELECT/INSERT/UPDATE via RLS; insert/update only while attempt `in_progress` |

### Design notes

- Answer keys and scoring metadata live only in `private.question_evaluation` (outside the data API schema surface).
- `assessment_attempt.state` holds a JSON progression blob for Stage 3; Stage 2 seeds a scaffold object.
- `attempt_answer.result` may hold safe scoring summaries later — never `correct_option_ids` / weights / ranking ideal.

## RPCs (authenticated)

| Function | Purpose |
| --- | --- |
| `create_assessment_attempt(mode, target_level, config)` | Create in-progress attempt |
| `list_assessment_attempts()` | Caller’s attempts, newest first |
| `get_assessment_attempt(id)` | Fetch owned attempt |
| `resume_assessment_attempt(id)` | Fetch owned `in_progress` attempt |
| `save_assessment_state(id, state)` | Persist progression blob |
| `record_attempt_answer(attempt_id, question_id, response)` | Server-side score via `private.score_response`; safe result only |
| `complete_assessment_attempt(id, state, summary)` | Mark completed + store derived summary |
| `list_concepts()` | Curriculum shell |

Private helpers: `private.clamp01`, `private.score_response` (not exposed on the data API).

TypeScript wrappers: `backend/assessment/api.ts`. Client leak guard: `assertNoEvaluationLeak`.

## Seed

`seed.sql` upserts **14 concept groups × 3 subconcepts** (42). It does **not** insert the 210-question bank (Stage 4).

```bash
aws amplifygen3 local backend seed
# or after reset:
aws amplifygen3 local reset --yes --seed
```

## Migration workflow

```bash
aws amplifygen3 local migration create --description "describe change"
# edit migrations/<timestamp>_....sql before apply
aws amplifygen3 local migration apply
aws amplifygen3 local migration list
aws amplifygen3 local db lint --schema public,private --level error
```

Offline structural check (no Docker):

```bash
npm run validate:migrations
```

## Auth linkage

Owner columns are `text not null default auth.uid()` referencing `auth."user"(id)`. Email/password auth is configured in `amplify.jsonc` (`backend.auth`). See [Email and password](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-password.html).

## Rules

- One-shot files: do not edit applied migrations (checksum mismatch).
- Every public table: `grant` + `enable row level security` + policies.
- Prefer `(select auth.uid())` in policies; index owner columns.
- `SECURITY DEFINER` only when necessary; always check `auth.uid()`; `set search_path = ''`.
- Never grant `private.question_evaluation` to browser roles.
