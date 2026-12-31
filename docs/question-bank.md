# Question bank (Stage 4)

## Layout

| Path | Role |
| --- | --- |
| `content/question-bank/packs.json` | Hand-authored interview-style packs (scenario + stems/options per topic) |
| `content/question-bank/packs-expansion.json` | Phase 5 original packs for new subconcepts |
| `content/question-bank/retakes.json` | Extra L1/L2/L3 item pool per subconcept for retakes |
| `content/question-bank/generate.mjs` | Builds 477 questions, curriculum seed, frontend concepts, and public notes |
| `content/question-bank/bank.json` | Generated payload including evaluation (validator / seed source) |
| `content/question-bank/public-bank.json` | Public-only copy (no evaluation) |
| `src/data/public-bank.json` | Browser-safe mirror of public-bank (no answer keys) |
| `content/question-bank/curriculum.ts` | Group/subconcept IDs |
| `content/question-bank/curriculum-meta.json` | Priorities, descriptions, dependencies (source of truth) |
| `content/question-bank/notes.json` | Original public study notes |
| `seeds/question-bank.sql` | Idempotent SQL for `public.question` + `private.question_evaluation` |
| `scripts/validate-question-bank.ts` | Structure, mirrors, metadata, passability, ranking start, letter diversity |

## Counts

- 14 groups, **53** subconcepts, **9** questions each = **477**
- Per subconcept: L1×3, L2×3, L3×3 (core six plus a retake item at each level)
- Attempt cap stays **6**; `itemSeed` rotates unused items; Staff prefers the deeper `-c` pool
- All six types present (`single`, `incorrect_assumption`, `multi_select`, `trade_off`, `consequence`, `ranking`)

## Commands

```bash
npm run generate:questions   # refresh bank.json + seeds/question-bank.sql
npm run validate:questions
aws amplifygen3 local backend seed                       # curriculum
aws amplifygen3 local backend seed --file seeds/question-bank.sql
```

## Research note

Topic coverage follows common System Design curricula (including publicly discussed outlines such as Hello Interview’s System Design in a Hurry). **All prompts, options, and explanations are original** and not copied from third-party question banks.
