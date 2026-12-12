# Amplify Gen 3 — CLI, docs verification, and free-tier notes

Verified against official AWS Amplify Gen 3 documentation on **2026-12-11** (America/Santo Domingo).

## CLI / toolchain verified on this machine

| Tool | Version / status |
| --- | --- |
| AWS CLI | **2.43.7** (upgraded from 2.34.48; Gen 3 needs **≥ 2.43**) |
| `aws amplifygen3` | Available (`aws amplifygen3 help` OK) |
| Node.js | **24.15.0** (docs ask for Node 24+ for fullstack tutorial; engines field requires `>=24`) |
| npm | 11.12.1 |
| Docker | Present (needed for `aws amplifygen3 local run`) |
| Amplify init | `aws amplifygen3 local init --type fullstack --app system-design-assessment` → wrote `amplify.jsonc`, `migrations/`, `.secrets/`, `amplify.local.json`, installed `@aws-amplifygen3/*` client packages |

**Important:** Gen 2 commands (`npm create amplify`, `npx ampx sandbox`) are **not** the Gen 3 path.

## Official docs consulted

| Topic | URL |
| --- | --- |
| Fullstack tutorial (init, local run, deploy) | https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-tutorial-fullstack.html |
| Core concepts (`amplify.jsonc`, envs, backends) | https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-core-concepts.html |
| Tables & migrations | https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html |
| RLS / grants | https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html |
| Frameworks (Vite SPA, no adapter for static) | https://docs.aws.amazon.com/amplify/latest/userguide/frameworks.html |
| Redirects / `spa_fallback` | https://docs.aws.amazon.com/amplify/latest/userguide/redirects.html |
| Pricing & spend limits | https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html |
| Marketing pricing (Basic $0) | https://aws.amazon.com/amplify/pricing/ |

## What is free / low-risk vs what charges

### Basic plan ($0 / month)

From [Pricing and spend limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html) and [aws.amazon.com/amplify/pricing](https://aws.amazon.com/amplify/pricing/):

- Hosting + serverless PostgreSQL + auth + data API included on **Basic**.
- Allowances include (account-shared unless noted): ~5 vCPU-hrs compute, 400 GB-hrs memory, 1M CDN requests, 100 GB transfer, **100 BCU-hrs per backend**, **up to 1 GB-month DB storage per branch** (account caps apply).
- When an allowance is exhausted, that resource **pauses** until the next month on Basic — overage is off by default, so Basic is designed not to bill unexpectedly.
- Limits: up to 25 apps, 2 environments each, up to 2 backends, 10 concurrent backend branches.
- Idle backends sleep after ~5 minutes; on Basic, unused backends may **pause after 7 days** and need `aws amplifygen3 backend resume`.

### Commands that create AWS resources (do not run without approval / valid creds)

| Command | Effect |
| --- | --- |
| `aws amplifygen3 create` | Creates cloud app + IAM roles |
| `aws amplifygen3 deploy` / `deploy --env production` | Creates/updates app, backend branches, applies migrations, builds hosting |
| Git-connected deploys | Same cloud side effects once the app exists |

### Safe local-only (no cloud)

| Command | Effect |
| --- | --- |
| `aws amplifygen3 local init` | Files only (`amplify.jsonc`, migrations scaffold, local secrets) |
| `aws amplifygen3 local run` / `stop` / `destroy` | Local Docker stack |
| `aws amplifygen3 local migration create` | Local SQL file |

## Free-tier / cost risks to watch

1. **First `deploy` provisions a real backend** in the AWS account (counts toward Basic backend limits and BCU/storage allowances).
2. **Production + preview** each get their own backend branch/data — two environments consume allowances separately where noted.
3. **Upgrade to Pro/Pro Plus** ($20 / $45) is paid; only do this with explicit approval.
4. **Overage** on Pro+ can bill if enabled — keep overage off unless approved.
5. **Other AWS services** outside Amplify Basic (manual Cognito, Aurora, S3 integrations you create yourself) can charge independently — avoid unless approved.
6. **Org Basic plan limits** — AWS may limit abusive/fraudulent Basic use; orgs have a finite number of Basic plans.

## AWS CLI profile (required)

Use the **`ic4`** named profile for every AWS / Amplify Gen 3 cloud command in this repo:

```bash
export AWS_PROFILE=ic4
# or: aws --profile ic4 …
aws sts get-caller-identity
aws amplifygen3 deploy
```

Default credentials without `ic4` may be invalid or point at the wrong account.

Verified **2026-12-12** (America/Santo Domingo): `aws --profile ic4 sts get-caller-identity` → account `732643068527`, user `nicoavn`.

## Go / no-go for cloud provisioning

- **Go for local development** with Docker + `local run` (no AWS profile required).
- **Cloud deploy** only with `AWS_PROFILE=ic4`, Amplify **Basic** confirmed, and explicit approval for first backend provisioning.
