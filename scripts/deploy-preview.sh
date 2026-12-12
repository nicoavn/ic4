#!/usr/bin/env bash
# Preview deploy for Amplify Gen 3. Requires a profile that can call amplifygen3
# (not blocked by org SCPs). Default profile for this project: ic4.
set -euo pipefail

PROFILE="${AWS_PROFILE:-ic4}"
export AWS_PROFILE="$PROFILE"

echo "Using AWS_PROFILE=$AWS_PROFILE"
aws sts get-caller-identity
aws amplifygen3 deploy --yes --logs

echo
echo "Next:"
echo "  1. Copy the Visit: URL into amplify.jsonc backend.auth.trustedOrigins"
echo "  2. Redeploy if you changed trustedOrigins"
echo "  3. Seed curriculum + question bank on the preview backend"
echo "  4. Walk the acceptance checklist (docs/acceptance-checklist.md)"
