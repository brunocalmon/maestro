# FIND-INT-047 — A list of command objects reaches the guards with its last command only

| Field | Value |
| --- | --- |
| ID | FIND-INT-047 |
| Status | fixed 2026-12-08 (059, 2.1.73) |
| Target | `src/hooks/claude-code.ts` (`PREAMBLE`) |
| Evidence | 2026-12-08, maestro probe: `commands: [{command: <secret read>}, {command: "ls"}]` is allowed by `guard-secrets`; with the order swapped it is denied. |
| Local mitigation | None. |
| Definitive fix | Read the `command` of every object of the list. |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q36). |
