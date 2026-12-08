# FIND-INT-052 — Nothing stops a push in `local` mode

| Field | Value |
| --- | --- |
| ID | FIND-INT-052 |
| Status | open |
| Target | Workflow guards in `src/guards/` |
| Evidence | 2026-12-08, reported from a test of a real clone outside this session (the Interview project); not reproduced by the maestro. No hook or check refuses `git push` with `workflow.mode: local`. |
| Local mitigation | None. |
| Definitive fix | No push of the ticket or default branch unless the human asks by name (plan step 7). |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q40). |
