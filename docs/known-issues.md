# Known issues

Last updated **2026-12-12** (America/Santo Domingo) — Stage 7 handoff.

## Blockers for cloud deploy

| Issue | Status |
| --- | --- |
| Amplify Gen 3 SCP (historical) | **Resolved for preview** — SCP edited; preview deployed at https://preview-vtqy--system-design-assessment.amplify.app |
| `organizations:LeaveOrganization` explicit deny | Open — project accounts cannot leave the managed org (not needed for preview). |
| Production not deployed | Open — deploy with `aws amplifygen3 deploy --env production` only after preview acceptance. |

## Product / test gaps

| Issue | Notes |
| --- | --- |
| Local-demo scoring is non-authoritative | Used when Amplify env is absent. Answer keys never ship to the browser. |
| Server history UI is summary-only | Local history is full; remote attempts are counted when signed in. |
| Playwright e2e does not require Docker backend | Demo-mode UI paths. Full authz needs `local run`. |
| Main JS chunk large (~680 kB) | Amplify client packages; code-splitting deferred. |
| Cloud preview URL not in `trustedOrigins` yet | Add after first successful deploy; see [handoff.md](./handoff.md). |

## Green locally (no cloud)

```bash
npm test && npm run validate:questions && npm run validate:migrations
npm run build && npm run test:e2e
```
