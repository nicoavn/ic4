# Local development

## Prerequisites

- Node.js **24+** (`node --version`)
- npm 10+
- AWS CLI **v2 ≥ 2.43** with `aws amplifygen3` (`aws amplifygen3 help`)
- For **cloud** commands only: named profile **`ic4`** (`export AWS_PROFILE=ic4`)
- Docker (or Finch) running (`docker info`) — required for the local Amplify backend

Docs: [Fullstack tutorial](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-tutorial-fullstack.html), develop-locally section linked from that page.

## Install

```bash
cd /Users/alvin/GitHub/ic4   # or your clone
nvm use 24                  # if using nvm
npm ci
```

## Frontend-only (no backend)

```bash
npm run dev
```

Open the Vite URL (default `http://localhost:5173`). Placeholder routes work without Amplify env vars. Calling `backend()` without env throws until local/cloud backend vars exist.

## Fullstack local (frontend + Postgres + auth)

Amplify Gen 3 local stack is **offline** (no AWS credentials required):

```bash
aws amplifygen3 local run
# or
npm run amplify:local
```

This starts the local backend container, applies `migrations/`, injects `AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, and runs the app. Stop with:

```bash
aws amplifygen3 local stop
# or
npm run amplify:stop
```

Other useful commands:

```bash
aws amplifygen3 local status
aws amplifygen3 local migration create --description "describe change"
aws amplifygen3 local migration apply
aws amplifygen3 local backend seed          # load seed.sql curriculum shell
aws amplifygen3 local db lint --schema public,private --level error
aws amplifygen3 local reset --yes --seed    # wipe local DB, remigrate, reseed
aws amplifygen3 local destroy               # stop and delete local data
```

Create a local test user (password on stdin):

```bash
printf %s 'YourPassword1' | aws amplifygen3 local backend user create --email you@example.com
```

## Tests

```bash
npm run validate:migrations   # offline SQL/RLS structure checks
npm test                      # Vitest unit
npm run test:e2e              # Playwright (starts Vite webServer)
```

## Notes

- `amplify.local.json` and `.secrets/` are gitignored — never commit them.
- Re-running `aws amplifygen3 local init` can rewrite `amplify.jsonc` and drop `spa_fallback`; restore it afterward (see [deployment.md](./deployment.md)).
