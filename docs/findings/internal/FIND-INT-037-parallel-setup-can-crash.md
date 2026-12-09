# FIND-INT-037 — Parallel `setup` runs on one project can crash

| Field | Value |
| --- | --- |
| ID | FIND-INT-037 |
| Status | open, priority low, accepted by the human (Q29) |
| Target | `src/agents/project.ts`, `src/config/write.ts` |
| Evidence | 2026-12-08, review 050: 30 rounds of 5 parallel runs, 13 processes died with `EEXIST` on `.claude/agents/maestro.md`. The write was already so before Phase 5. Config writes are not atomic. |
| Local mitigation | Run one `setup` at a time. |
| Definitive fix | Treat `EEXIST` as already there and write by rename. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
