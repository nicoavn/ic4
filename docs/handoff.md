# Handoff — System Design Assessment MVP

**Date:** 2026-12-12 (America/Santo Domingo)  
**Repo:** https://github.com/nicoavn/ic4  
**App name (Amplify):** `system-design-assessment`

## What shipped (code)

| Stage | PR | Contents |
| --- | --- | --- |
| 0–3 | [#1](https://github.com/nicoavn/ic4/pull/1) | Amplify Gen 3 scaffold, auth/schema/RLS/RPCs, adaptive engine |
| 4 | [#2](https://github.com/nicoavn/ic4/pull/2) | 210-question bank + evaluation seed + validator |
| 5 | [#3](https://github.com/nicoavn/ic4/pull/3) | Product UI (landing → assessment → results → study → history → auth) |
| 6 | [#4](https://github.com/nicoavn/ic4/pull/4) | Playwright e2e, CI, exit/resume fix, known issues |
| 7 | this branch | Deploy runbook, acceptance checklist, post-deploy scripts; **cloud preview not created** |

Merge order: `#1 → #2 → #3 → #4 → #5` (Stage 7 PR).

## Local run (works today)

```bash
nvm use 24
npm ci
aws amplifygen3 local run
# other terminal:
aws amplifygen3 local backend seed
aws amplifygen3 local backend seed --file seeds/question-bank.sql
printf %s 'YourPassword1' | aws amplifygen3 local backend user create --email you@example.com
```

Frontend: Vite URL from `local run` (typically `http://localhost:5173`).  
Without backend: `npm run dev` uses **local-demo** scoring (no answer keys in the browser).

## Cloud deploy status

**Blocked.** Account `732643068527` (`AWS_PROFILE=ic4`) is a Sign up for AWS **(new)** project account. Org SCP `p-yszzww9v` explicitly denies `amplifygen3:*`. Latest retry request ID: `c6884d77-5b07-47b0-a270-e44a943f8fb6`.

**Unblock (pick one):**

1. [settings.aws.com](https://settings.aws.com) → upgrade if needed → Projects → **Explore advanced features** → then edit SCPs to allow Amplify Gen 3; or  
2. Create a classic **Sign up for AWS (advanced)** account, configure a new CLI profile, deploy there.

Exact steps: [deployment.md](./deployment.md), [known-issues.md](./known-issues.md).

## After cloud is allowed

```bash
export AWS_PROFILE=ic4   # or the new classic-account profile
./scripts/deploy-preview.sh
./scripts/post-deploy-seed.sh   # once backend URL/key available via CLI/docs
```

Then:

1. Copy preview URL into `amplify.jsonc` → `backend.auth.trustedOrigins`
2. Redeploy
3. Sign up, run Quick assessment, check results/study guide
4. Only then: `aws amplifygen3 deploy --env production`

## Cost intent

Amplify Gen 3 **Basic ($0)** — hosting + Postgres + auth + Data API with allowances that pause instead of billing. Keep overages off. See [cost-and-cli.md](./cost-and-cli.md).

## Security invariants

- Answer keys live only in `private.question_evaluation` (no client grants)
- Browser loads `src/data/public-bank.json` only (no evaluation fields)
- Scoring authoritative path: `record_attempt_answer` / `complete_assessment_attempt`
- Never put service-role / RLS-bypass secrets in `VITE_*`

## Verify before claiming done

```bash
npm run validate:migrations
npm run validate:questions
npm test
npm run build
npm run test:e2e
```

Acceptance checklist: [acceptance-checklist.md](./acceptance-checklist.md).
