# FIND-INT-092 — A second `setup` rewrites the install record

| Field | Value |
| --- | --- |
| ID | FIND-INT-092 |
| Status | open, priority low |
| Target | `src/setup/run.ts`, `.maestro/install.json` |
| Evidence | 2026-12-12, both end-to-end runs: after a second `setup`, `git status` shows only `.maestro/install.json`, with new `installedAt` values and without `trace`. No file of the person changes. |
| Local mitigation | None needed; discard or commit the change. |
| Definitive fix | Keep `installedAt` of an unchanged entry. |
| New ticket? | No: ticket 2. |
| Before/after merge | After: no content of the person is touched. |
