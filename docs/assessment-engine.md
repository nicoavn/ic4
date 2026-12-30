# Assessment engine

Stage 3 implements a deterministic adaptive engine under `backend/assessment/engine/`. It is independent of React.

## Modules

| Module | Responsibility |
| --- | --- |
| `evaluation.ts` | Six question types: single, multi_select formula, incorrect_assumption, trade_off/consequence weights, ranking distance |
| `selection.ts` | L1→L2→L3, confirmation alternatives, no repeats, max 6/subconcept; `itemSeed` rotates unused items; Staff prefers deeper `-c` items |
| `mastery.ts` | Knowledge ceiling; mastery on 20/35/45 capacity normalized over evidence |
| `confidence.ts` | Consistency/evidence metric separate from mastery |
| `recommendations.ts` | Derived study guide from results + concept priorities/dependencies (no AI, no study_plans tables) |
| `progression.ts` | State transitions: submit → score → update → next/complete |

Engine version: `0.1.0-stage3`.

## Authoritative scoring

`private.score_response` + `public.record_attempt_answer` (SECURITY DEFINER) read `private.question_evaluation` and return **safe** result fields only (`score`, `passed`, `type`, `level`, `engineVersion`). Correct option IDs, weights, ranking ideals, and explanations never leave the server.

Progression/orchestration for unit tests lives in TypeScript (`submitAnswer`). Persistence uses existing RPCs:

- `save_assessment_state`
- `complete_assessment_attempt(state, summary)` — rejects summaries that look like evaluation leaks

## Client contract

1. Load public questions only.
2. Run / mirror progression with `engine.submitAnswer` locally for UX, but **always** record answers via `record_attempt_answer` so scoring is server-side.
3. On completion, call `complete_assessment_attempt` with summary from `buildResultSummary` (no forbidden keys).

## Tests

```bash
npm test
```

Covers evaluation, mastery, confidence, selection/progression transitions, and recommendations.
