# FIND-INT-058 — A batch of commands is not judged when `awk` fails

| Field | Value |
| --- | --- |
| ID | FIND-INT-058 |
| Status | fixed 2026-12-09 (078, 2.1.86) |
| Target | `src/hooks/claude-code.ts`, `_hook_commands` |
| Evidence | 2026-12-09, maestro probe with a failing `awk`: a hard reset sent as a single command is stopped, the same one inside `commands[]` is allowed. |
| Local mitigation | None needed while `awk` works. |
| Definitive fix | Fall back to the raw event text when the extraction fails. |
| New ticket? | Not decided. |
| Before/after merge | Not decided. |
