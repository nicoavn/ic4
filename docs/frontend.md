# Frontend (Stage 5)

## Routes

| Path | Surface |
| --- | --- |
| `/` | Landing (brand, CTA, what/who/how/results) |
| `/assessment` | Setup: Quick / Comprehensive / Custom; Mid / Senior / Staff |
| `/assessment/run` | Adaptive run UI (scenario, options, progress, record-only mid feedback) |
| `/results/:attemptId` | Mastery, confidence, strengths/weaknesses, insufficient evidence |
| `/study-guide` | Priority list, expand, local complete marks, Markdown export, print |
| `/history` | Local completions + optional server attempt count |
| `/auth` | Sign up / in / reset |
| `/privacy` | Privacy notice |

## Scoring modes

- **server** — `record_attempt_answer` / `complete_assessment_attempt` when Amplify env is present.
- **local-demo** — progression uses `applyScoredAnswer` with a non-authoritative demo score. **Answer keys are never shipped to the browser** (`src/data/public-bank.json` has no evaluation fields).

## Data

- Public questions: `src/data/public-bank.json` (generated).
- Concepts: `src/data/concepts.ts`.
- Active attempt + study checkmarks: `localStorage`.
