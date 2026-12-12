# Known issues (Stage 6)

Last updated **2026-12-12** (America/Santo Domingo).

## Blockers for Stage 7 (cloud)

| Issue | Status |
| --- | --- |
| Amplify Gen 3 deploy denied by org SCP (`amplifygen3:GetApp`) | Open — AWS **Sign up for AWS (new)** project account; SCP admin needs **advanced features** in [settings.aws.com](https://settings.aws.com) or a classic **Sign up for AWS (advanced)** account. See [deployment.md](./deployment.md). |
| `organizations:LeaveOrganization` explicit deny | Open — project accounts cannot leave the managed org. |

## Product / test gaps

| Issue | Notes |
| --- | --- |
| Local-demo scoring is non-authoritative | Used when Amplify env is absent. Answer keys never ship to the browser; scores are synthetic for UX only. |
| Server history UI is summary-only | History page shows local completions fully; remote attempts are counted when signed in, not fully mirrored yet. |
| Playwright e2e does not require Docker backend | Covers demo-mode UI paths. Full authz/isolation needs `aws amplifygen3 local run` + manual/scripted RPC checks. |
| Main JS chunk large (~680 kB) | Amplify client packages; code-splitting deferred. |

## Green locally (no cloud)

```bash
npm test
npm run validate:questions
npm run validate:migrations
npm run build
npm run test:e2e
```
