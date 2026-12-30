# Known issues

Last updated **2026-12-30** (America/Santo Domingo) — study-guide and seeded-content pass.

## Blockers for cloud deploy

| Issue | Status |
| --- | --- |
| Amplify Gen 3 SCP (historical) | **Resolved for preview** — SCP edited; preview deployed at https://preview-vtqy--system-design-assessment.amplify.app |
| `organizations:LeaveOrganization` explicit deny | Open — project accounts cannot leave the managed org (not needed for preview). |
| Production not deployed | Open — deploy with `aws amplifygen3 deploy --env production` only after preview acceptance. |

## Product / test gaps

| Issue | Notes |
| --- | --- |
| Local-demo scoring is non-authoritative | Used when Amplify env is absent. Answer keys never ship to the browser. Demo scores ignore keys. |
| Server history UI is still mostly local | Study guide can load `assessment_attempt.summary` by id when signed in; History still lists local completions. |
| Playwright e2e does not require Docker backend | Demo-mode UI paths. Full authz needs `local run`. |
| Main JS chunk large (~680 kB) | Amplify client packages; code-splitting deferred. |
| Cloud preview URL not in `trustedOrigins` yet | Add after first successful deploy; see [handoff.md](./handoff.md). |

## Green locally (no cloud)

```bash
npm test && npm run validate:questions && npm run validate:migrations
npm run build && npm run test:e2e
```
