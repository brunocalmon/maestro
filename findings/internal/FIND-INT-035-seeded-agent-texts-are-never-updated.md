# FIND-INT-035 — Projects already set up keep the old agent texts

| Field | Value |
| --- | --- |
| ID | FIND-INT-035 |
| Status | open, priority low, not blocking |
| Target | `src/agents/seed.ts` |
| Evidence | 2026-12-08, executor 046: seeded `.maestro/subagents/*` files are never overwritten, so new delivered texts reach only new projects. |
| Local mitigation | None. |
| Definitive fix | The human decides whether `setup` updates a seeded file that was never edited. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
