# FIND-INT-054 — Moving a session to another directory is undocumented

| Field | Value |
| --- | --- |
| ID | FIND-INT-054 |
| Status | fixed 2026-12-09 (070, 071, 2.1.82) |
| Target | `how-to/` |
| Evidence | 2026-12-08, reported from a test of a real clone outside this session (the Interview project); not reproduced by the maestro. A shell `cd` does not change which `.claude/settings.json` the session loads, so hooks and skills there never run. |
| Local mitigation | None. |
| Definitive fix | A runbook on moving the session with the directory-change tool (plan step 9). |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q40). |
