# Known issues

Last updated **2026-12-12** (America/Santo Domingo) — Stage 7 handoff.

## Blockers for cloud deploy

| Issue | Status |
| --- | --- |
| Amplify Gen 3 deploy denied by org SCP | **Open** — After advanced features, deny is from `AdvancedModeRegionRestrictionSecurityControlPolicy` (`p-e2req12x`). Do **not** delete it (AccessDenied / AWS keeps it). **Edit** from the **management account** (`479814203886`): add `amplifygen3:*` to the `UsEast1Partitional` / related `NotAction` allowlists, or detach from the org root. Wrong account (project / Identity Delegated Admin) cannot save/delete. |
| `organizations:LeaveOrganization` explicit deny | Open — project accounts cannot leave the managed org. |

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
