# Question bank (Stage 4)

## Layout

| Path | Role |
| --- | --- |
| `content/question-bank/packs.json` | Hand-authored interview-style packs (scenario + stems/options per topic) |
| `content/question-bank/generate.mjs` | Builds 210 questions from packs.json |
| `content/question-bank/bank.json` | Generated payload including evaluation (validator / seed source) |
| `content/question-bank/public-bank.json` | Public-only copy (no evaluation) |
| `src/data/public-bank.json` | Browser-safe mirror of public-bank (no answer keys) |
| `content/question-bank/curriculum.ts` | Group/subconcept IDs aligned with `seed.sql` |
| `seeds/question-bank.sql` | Idempotent SQL for `public.question` + `private.question_evaluation` |
| `scripts/validate-question-bank.ts` | Structure, IDs, types, levels, no placeholders |

## Counts

- 14 groups × 3 subconcepts × 5 questions = **210**
- Per subconcept: L1×2, L2×2, L3×1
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
