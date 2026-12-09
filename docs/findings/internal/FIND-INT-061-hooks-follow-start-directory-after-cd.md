# FIND-INT-061 — After `/cd`, maestro hooks still run from the start directory

| Field | Value |
| --- | --- |
| ID | FIND-INT-061 |
| Status | open |
| Target | `src/hooks/claude-code.ts`, hook command through `CLAUDE_PROJECT_DIR` |
| Evidence | 2026-12-09, documentation (permissions page, moving a session) read against the hook command; not observed in a live session. |
| Local mitigation | Start a new session in the directory (`how-to/session-directory.md`). |
| Definitive fix | Not decided. |
| New ticket? | Not decided. |
| Before/after merge | Not decided. |
