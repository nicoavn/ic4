# Acceptance checklist

Use before calling the MVP “deployed” or “complete.”

## Product path

- [ ] Landing shows brand + Start assessment CTA
- [ ] Setup defaults: Comprehensive + Senior; Custom can select groups
- [ ] Assessment shows scenario, options, progress; mid-flow feedback is score-only (no explanations/keys)
- [ ] Exit preserves attempt; Resume works; Discard clears
- [ ] Results show mastery, confidence, strengths/weaknesses, insufficient evidence
- [ ] Study guide: priority list, expand, local complete, Markdown export, print
- [ ] History lists completions; privacy notice reachable
- [ ] Auth sign-up/in works against Amplify backend (local or cloud)

## Backend / security

- [ ] Migrations apply; curriculum + question-bank seeds load
- [ ] User A cannot read User B attempts (RLS)
- [ ] Client never receives `correctOptionIds`, `weights`, `rankingIdeal`, `explanation`
- [ ] `npm run validate:questions` and `validate:migrations` pass

## Tests

- [ ] `npm test` green
- [ ] `npm run test:e2e` green
- [ ] `npm run build` green

## Cloud (Stage 7)

- [ ] Preview deploy succeeds (`aws amplifygen3 deploy` with correct profile)
- [ ] Preview URL in `trustedOrigins`; auth works on hosted URL
- [ ] Seeds applied on preview backend
- [ ] Production deploy only after preview walkthrough (`--env production`)
- [ ] Cost note: Amplify Basic, no unexpected paid plans

## Current blocker

- [x] Cloud preview **not** created — SCP deny on `amplifygen3` (see [known-issues.md](./known-issues.md))
