# FIND-INT-035 — Projects already set up keep the old agent texts

| Field | Value |
| --- | --- |
| ID | FIND-INT-035 |
| Status | fixed 2026-12-12 (phase 8c): `setup` refreshes a never-edited seeded file to the delivered text (`src/agents/seed.ts`, `tests/agents-seed-refresh.test.ts`); edited files are kept |
| Target | `src/agents/seed.ts` |
| Evidence | 2026-12-08, executor 046: seeded `.maestro/subagents/*` files are never overwritten, so new delivered texts reach only new projects. |
| Local mitigation | None. Confirmed on 2026-12-12: this repository's `.claude/agents/maestro.md` carries the old short text, not the current `behavior.md`. |
| Definitive fix | The human decides whether `setup` updates a seeded file that was never edited. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
