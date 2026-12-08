# FIND-INT-059 — Added context with a tab or control character can produce invalid JSON

| Field | Value |
| --- | --- |
| ID | FIND-INT-059 |
| Status | open |
| Target | `src/hooks/claude-code.ts`, `additionalContext` escaping |
| Evidence | 2026-12-09, reported by the delegation 068 executor; not reproduced by the maestro. |
| Local mitigation | None. |
| Definitive fix | Escape control characters, as `_hook_json` does. |
| New ticket? | Not decided. |
| Before/after merge | Not decided. |
