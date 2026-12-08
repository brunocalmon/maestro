# FIND-INT-056 — `guard-destructive` misses a prefixed destructive command

| Field | Value |
| --- | --- |
| ID | FIND-INT-056 |
| Status | fixed 2026-12-09 (065, 066, 2.1.78) |
| Target | `resources/hooks/guard-destructive.md`, command position |
| Evidence | 2026-12-08, maestro probe: a hard reset after `then`, `sudo` or `VAR=x` on one line is allowed; alone it is stopped. |
| Local mitigation | None. |
| Definitive fix | Treat keywords, wrappers and assignments as part of the command position. |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q43). |
