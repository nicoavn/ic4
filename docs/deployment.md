# Deployment

Use profile **`ic4`** (or your classic-account profile) for all cloud Amplify Gen 3 commands. See [cost-and-cli.md](./cost-and-cli.md) and [handoff.md](./handoff.md).

```bash
npm run deploy:preview    # AWS_PROFILE=ic4 aws amplifygen3 deploy --yes --logs
npm run deploy:notes      # post-deploy reminder checklist
```

## Blocker (2026-12-12, America/Santo Domingo)

First preview deploy was attempted from `bot/stage-5-frontend-ebe5` with `AWS_PROFILE=ic4`:

```text
aws amplifygen3 deploy --yes --logs
```

**Result:** no deployment created. IAM user `nicoavn` (`732643068527`) is denied Amplify Gen 3 by an **Organizations SCP**:

- Policy: `arn:aws:organizations::479814203886:policy/o-etk2lwf1b2/service_control_policy/p-yszzww9v`
- Denied actions observed: `amplifygen3:GetApp`, `amplifygen3:ListApps`
- Region attempted: `us-east-1`
- Request ID: `a631a581-4cf0-4ffa-b3e4-caed9c1fbf5f`

**Unblock:** org admin work happens in the **management account**, not in `ic4`.

| | |
| --- | --- |
| Member (this profile) | `732643068527` (`AWS_PROFILE=ic4`) |
| Organization | `o-etk2lwf1b2` |
| Management account | `479814203886` |
| Management email | `sa.csoler@gmail.com` |

Your IAM user already has `AdministratorAccess` + `AdministratorAccess-Amplify`; SCPs still win. IAM simulation also shows `organizations:LeaveOrganization` is **explicitly denied**, so this member account cannot leave the org by itself.

**Why Organizations says “Available with advanced features”:** this is a **Sign up for AWS (new)** project account. AWS manages SCPs until you activate advanced features in [AWS Settings](https://settings.aws.com) (Projects → Explore advanced features). That step is irreversible and usually needs an account **upgrade** first. After activation you can edit SCPs and allow `amplifygen3:*`. Project accounts **cannot leave** the org.

**Practical options:** (1) activate advanced features via `settings.aws.com` then allow Amplify Gen 3 in SCPs, or (2) create a classic **Sign up for AWS (advanced)** account and deploy there. Until then: `aws amplifygen3 local run` only.

## Config source of truth

Version-controlled **`amplify.jsonc`** (Gen 3), including:

- `deploy.install` / `deploy.build` / `deploy.output_directory` (`dist` for Vite)
- `backend: {}` for fullstack
- `spa_fallback: "/index.html"` for React Router

Docs: [Configuration / amplify.jsonc](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-core-concepts.html), [Redirects](https://docs.aws.amazon.com/amplify/latest/userguide/redirects.html).

Gen 2 `amplify.yml` is **not** the primary config for this project.

## Preview (default)

```bash
export AWS_PROFILE=ic4   # required for this project
aws sts get-caller-identity
aws amplifygen3 deploy
# equivalent: aws amplifygen3 deploy --env preview
```

First deploy creates the app + backend in AWS and applies pending migrations. Output includes a preview URL.

## Production

```bash
export AWS_PROFILE=ic4
aws amplifygen3 deploy --env production
```

Always name production explicitly. Test schema and app behavior on preview first.

## SPA routing checklist

1. Keep `"spa_fallback": "/index.html"` in `amplify.jsonc`.
2. Do **not** add a catch-all `/*` rewrite (breaks JS/CSS).
3. After `local init` / `local backend add`, re-check that `spa_fallback` is still present.

## Secrets

- Browser may use **publishable** backend URL/key only.
- Never put RLS-bypass / service-role material in `VITE_` env vars.
- Manage non-publishable secrets via Amplify env/secret tooling, not committed files.

## Cleanup (destructive)

```bash
aws amplifygen3 app delete --app system-design-assessment --yes
```

Deletes app, environments, backends, and users. Irreversible.
