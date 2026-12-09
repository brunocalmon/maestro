# FIND-INT-018 — Wayfinder status and next-session prompt are not emitted by the tool

| Field | Value |
| --- | --- |
| ID | FIND-INT-018 |
| Status | fixed 2026-12-09, accepted by the human at the Phase 7 gate (`maestro ticket status`, ADR 0027) |
| Target | kit rules and status output (Phase 4) |
| Evidence | Raised by the human outside the maestro session; see `docs/tickets/CLAUDE-KIT-001/LOGBOOK.md`, 2026-12-07, "Two more Phase 4 requirements captured". |
| Local mitigation | Instructions (Phase 4) and, since Phase 7, the command `maestro ticket status`; the tool cannot force the agent to run it. Evidence: ADR 0027, `src/ticket/status.ts`, `tests/ticket-status.test.ts`. |
| Definitive fix | The tool itself always surfaces the Wayfinder block and the next-session kickoff prompt. |
| New ticket? | No. Handled inside CLAUDE-KIT-001. |
| Before/after merge | Not blocking for Phase 3. |
