# FIND-INT-018 — Wayfinder status and next-session prompt are not emitted by the tool

| Field | Value |
| --- | --- |
| ID | FIND-INT-018 |
| Status | open: instructions delivered in Phase 4, tool output in Phase 7 (Q20) |
| Target | kit rules and status output (Phase 4) |
| Evidence | Raised by the human outside the maestro session; see `docs/CLAUDE-KIT-001/LOGBOOK.md`, 2026-12-07, "Two more Phase 4 requirements captured". |
| Local mitigation | None enforced. |
| Definitive fix | The tool itself always surfaces the Wayfinder block and the next-session kickoff prompt. |
| New ticket? | No. Handled inside CLAUDE-KIT-001. |
| Before/after merge | Not blocking for Phase 3. |
