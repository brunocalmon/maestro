# FIND-INT-035 — Projects already set up keep the old agent texts

| Field | Value |
| --- | --- |
| ID | FIND-INT-035 |
| Status | open, priority raised to high on 2026-12-12 (see FIND-INT-071); the refresh is in phase 8c |
| Target | `src/agents/seed.ts` |
| Evidence | 2026-12-08, executor 046: seeded `.maestro/subagents/*` files are never overwritten, so new delivered texts reach only new projects. |
| Local mitigation | None. Confirmed on 2026-12-12: this repository's `.claude/agents/maestro.md` carries the old short text, not the current `behavior.md`. |
| Definitive fix | The human decides whether `setup` updates a seeded file that was never edited. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
