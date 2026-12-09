# FIND-INT-029 — `setup` rewrites `install.json` on every run

| Field | Value |
| --- | --- |
| ID | FIND-INT-029 |
| Status | open, low |
| Target | `src/setup/run.ts`, `.maestro/install.json` |
| Evidence | Delegation 039: a second `setup` with nothing changed rewrites every `installedAt` and `trace`. The base commit `b77e0e7` already set both on each run. The `setup` usage text calls such a run a no-op. |
| Local mitigation | None needed: no user file changes. |
| Definitive fix | Keep the earlier values when nothing else in the entry changed, or correct the usage text. |
| New ticket? | No. |
| Before/after merge | After. |
