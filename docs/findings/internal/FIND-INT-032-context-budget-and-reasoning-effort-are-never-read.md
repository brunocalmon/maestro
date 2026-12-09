# FIND-INT-032 — `context_budget` and `reasoning_effort` are never read

| Field | Value |
| --- | --- |
| ID | FIND-INT-032 |
| Status | open, priority low, not blocking |
| Target | `src/config/schema.ts` (`maestro.cognition`) |
| Evidence | 2026-12-07: a search of `src/` and `resources/` finds both only in the schema and its defaults. |
| Local mitigation | None. |
| Definitive fix | Use them in the projection, or delete them. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
