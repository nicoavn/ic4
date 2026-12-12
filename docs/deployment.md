# Deployment (stub)

**Do not deploy from Stage 0–1** until AWS credentials are valid and free-tier provisioning is explicitly approved. See [cost-and-cli.md](./cost-and-cli.md).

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
