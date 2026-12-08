# FIND-INT-043 — A `commands[]` list is cut at the first `]`

| Field | Value |
| --- | --- |
| ID | FIND-INT-043 |
| Status | open |
| Target | `src/hooks/claude-code.ts` (`PREAMBLE`) |
| Evidence | 2026-12-08, delegation 055 and maestro probe: a batch holding `[ -d x ]` and then `cat` of an env file is allowed by `guard-secrets`; without the first command it is denied. The extraction serves every shell guard. |
| Local mitigation | None. |
| Definitive fix | Read the whole JSON string list, with tests on brackets inside commands. |
| New ticket? | No. Waits for the human's decision on fixing it in Phase 6. |
| Before/after merge | Recommended before the Phase 6 merge. |
