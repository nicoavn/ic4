# Frontend (Stage 5)

Visual system: Drafting Desk tokens from the Stitch project **Study Guide Redesign** (`screens/design-system/`). Assessment run uses a topic queue rail plus quiz stage; the live question bank and scoring flows are unchanged.

## Routes

| Path | Surface |
| --- | --- |
| `/` | Landing (brand, CTA, what/who/how/results) |
| `/assessment` | Setup: Quick / Comprehensive / Custom; Mid / Senior / Staff |
| `/assessment/run` | Adaptive run UI (scenario, options, progress, record-only mid feedback) |
| `/results/:attemptId` | Mastery, confidence, strengths/weaknesses, insufficient evidence |
| `/study-guide` | Redirects to the latest local attempt |
| `/study-guide/:attemptId` | Attempt-bound study guide: notes, deps, practice prompts, Done, export, print |
| `/history` | Local completions + optional server attempt count |
| `/auth` | Sign up / in / reset |
| `/privacy` | Privacy notice |

## Scoring modes

- **server** — `record_attempt_answer` / `complete_assessment_attempt` when Amplify env is present.
- **local-demo** — progression uses `applyScoredAnswer` with a non-authoritative demo score. **Answer keys are never shipped to the browser** (`src/data/public-bank.json` has no evaluation fields).

## Data

- Public questions: `src/data/public-bank.json` (generated).
- Concepts: `src/data/concepts.ts` (generated from curriculum-meta).
- Study notes: `src/data/study-notes.json` (public; no answer keys).
- Active attempt + study checkmarks: `localStorage` (Done keyed by attempt + subconcept).
