# FIND-INT-083 — The operating guide and the section "How the Maestro delegates" were not found

| Field | Value |
| --- | --- |
| ID | FIND-INT-083 |
| Status | fixed by step 117 (`docs/workflow/operating-guide.md`); archive when the human passes the gate |
| Target | `docs/`, `REQUIREMENTS.md` of CLAUDE-KIT-001 (Phase 8 criteria 1 and 4, requirement 11) |
| Evidence | 2026-12-12: a case-insensitive search of the repository (without `node_modules`, `dist` and delegation records) for "How the Maestro delegates" and "operating guide" finds only the requirements, the phase list and ADR 0014, no guide and no such section. Criteria 2 and 3 were not checked. |
| Local mitigation | None. `docs/workflow/` documents the commands, not the two walkthroughs. |
| Definitive fix | Write the guide (empty and existing project) with commands that were run, including the section, then check the four Phase 8 criteria. |
| New ticket? | No: Phase 8 of CLAUDE-KIT-001. |
| Before/after merge | Before: it is a Phase 8 gate criterion. |
