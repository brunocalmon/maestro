# FIND-INT-044 — Configured projects keep the old hooks-fallback block

| Field | Value |
| --- | --- |
| ID | FIND-INT-044 |
| Status | open |
| Target | `src/extensions/router.ts`, `createExtension` |
| Evidence | 2026-12-08, delegation 056 report: a registered block is not replaced, so the new fallback line reaches new projects only. Not reproduced by the maestro. |
| Local mitigation | None. |
| Definitive fix | Update the registered block when its text changed and the person did not edit it. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
