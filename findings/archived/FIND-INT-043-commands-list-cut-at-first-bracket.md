# FIND-INT-043 — A `commands[]` list is cut at the first `]`

| Field | Value |
| --- | --- |
| ID | FIND-INT-043 |
| Status | fixed 2026-12-08 (057, 2.1.71) |
| Target | `src/hooks/claude-code.ts` (`PREAMBLE`) |
| Evidence | 2026-12-08, delegation 055 and maestro probe: a batch holding `[ -d x ]` and then `cat` of an env file is allowed by `guard-secrets`; without the first command it is denied. The extraction serves the shell-script guards; the guards that call `maestro guard` parse the event themselves. |
| Local mitigation | None. |
| Definitive fix | Read the whole JSON string list, with tests on brackets inside commands. |
| New ticket? | No. Fixed in Phase 6, after step 2 (Q34). |
| Before/after merge | Before the Phase 6 merge. |
