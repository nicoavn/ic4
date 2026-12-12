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

- [x] Preview deploy succeeds — https://preview-vtqy--system-design-assessment.amplify.app
- [x] Preview URL in `trustedOrigins`; redeployed
- [x] Seeds applied on preview backend (curriculum + question bank)
- [ ] Manual walkthrough on preview (sign in → Quick assessment → results/study)
- [ ] Production deploy only after preview walkthrough (`--env production`)
- [ ] Cost note: Amplify Basic, no unexpected paid plans

## Preview test user (CLI)

`preview-tester@example.com` created on preview (password set at create time; rotate if shared).
