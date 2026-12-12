# Database (stub)

## Platform

Amplify Gen 3 managed **PostgreSQL 17** with a generated data API. Schema changes ship as SQL files under `migrations/`.

Docs: [Tables and migrations](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html), [Secure your data](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html).

## Migration workflow

```bash
aws amplifygen3 local migration create --description "create concepts"
# edit migrations/<timestamp>_create_concepts.sql
aws amplifygen3 local run          # apply locally
# later, with approval:
aws amplifygen3 deploy --env preview
aws amplifygen3 migration list --env preview
```

Rules:

- One-shot files: do not edit applied migrations (checksum mismatch).
- Every public table: `grant` + `enable row level security` + policies.
- Owner columns: `text not null default auth.uid()` (not uuid).
- Prefer `(select auth.uid())` in policies; index owner columns.
- Keep evaluation tables out of client reach (no grant to `authenticated`/`anon`, or non-`public` schema).

## Planned tables (Stage 2)

See [architecture.md](./architecture.md). No production migrations in Stage 0–1 (`migrations/` is empty except `.gitkeep`).
