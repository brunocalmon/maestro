# FIND-INT-060 — Tool input can override event fields read by `_hook_str`

| Field | Value |
| --- | --- |
| ID | FIND-INT-060 |
| Status | open |
| Target | `src/hooks/claude-code.ts`, `_hook_str` (`tool_name`, `session_id` and others) |
| Evidence | 2026-12-09, reported by the delegation 068 executor; not reproduced by the maestro. The last match at any depth wins. |
| Local mitigation | None. |
| Definitive fix | Read these fields at top level only. |
| New ticket? | Not decided. |
| Before/after merge | Not decided. |
