#!/usr/bin/env bash
# Prints post-deploy steps. Cloud seed commands vary by Amplify Gen 3 CLI version;
# prefer the commands printed by `aws amplifygen3 help` / backend docs after deploy.
set -euo pipefail

cat <<'EOF'
Post-deploy checklist
=====================

1. Preview URL
   - From deploy output "Visit:" line
   - Add to amplify.jsonc → backend.auth.trustedOrigins (https://…)
   - Redeploy: AWS_PROFILE=ic4 aws amplifygen3 deploy --yes

2. Seed data (cloud)
   - Apply pending migrations (deploy usually does this)
   - Load curriculum: use Amplify Gen 3 backend seed against the preview env
     (same seed.sql + seeds/question-bank.sql as local)
   - Confirm: aws amplifygen3 … help | rg -i seed

3. Create a test user on the preview backend and walk:
   - Sign up → assessment (Quick) → results → study guide → history

4. Production (only after preview OK)
   AWS_PROFILE=ic4 aws amplifygen3 deploy --env production --yes
   Add production URL to trustedOrigins and redeploy production.

5. If deploy fails with SCP amplifygen3 deny
   See docs/deployment.md and docs/known-issues.md
EOF
