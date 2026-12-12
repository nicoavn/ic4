# Assessment engine (stub)

Stage 3 implements deterministic, testable logic under `backend/assessment/`:

- Question selection (levels 1→2→3, confirmation alternatives, no repeats, max 5/subconcept)
- Evaluation for six question types
- Knowledge ceiling, mastery (20/35/45 normalized), confidence separate from score
- Persistence of progression state; completion summary
- Study recommendations derived from results + concept metadata (**no AI**)

Stage 2 adds session contracts/API wrappers and SQL RPCs for create/list/get/resume/save-state/record-answer. Scoring still returns `engineVersion: 0.0.0-scaffold` only — no adaptive selection or mastery yet.

Question bank authoring is Stage 4 (Hello Interview may be used as research reference only; content must be original).
