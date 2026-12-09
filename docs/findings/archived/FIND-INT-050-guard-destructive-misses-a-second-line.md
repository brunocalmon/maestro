# FIND-INT-050 — `guard-destructive` misses a destructive command on a second line

| Field | Value |
| --- | --- |
| ID | FIND-INT-050 |
| Status | fixed 2026-12-08 (062, 2.1.75) |
| Target | `resources/hooks/guard-destructive.md` |
| Evidence | 2026-12-08, maestro probe: a hard reset alone is stopped; the same command on the second line of `ls` is allowed. The command reaches the guard with the line break still escaped. |
| Local mitigation | None. |
| Definitive fix | Read an escaped line break as a command start, without matching quoted text. |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q39). |
