# Assessment engine (stub)

Stage 3 implements deterministic, testable logic under `backend/assessment/`:

- Question selection (levels 1→2→3, confirmation alternatives, no repeats, max 5/subconcept)
- Evaluation for six question types
- Knowledge ceiling, mastery (20/35/45 normalized), confidence separate from score
- Persistence of progression state; completion summary
- Study recommendations derived from results + concept metadata (**no AI**)

Stage 0–1 only exports scaffold types/version constants and a Zod `PublicQuestion` schema for public content shape. No scoring or selection yet.

Question bank authoring is Stage 4 (Hello Interview may be used as research reference only; content must be original).
