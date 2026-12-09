# FIND-INT-067 — An invalid `workflow.ticket.pattern` falls back to the default without a message

| Field | Value |
| --- | --- |
| ID | FIND-INT-067 |
| Status | open, scope not decided |
| Target | `src/config/workflow.ts` (validation), `src/ticket/context.ts` (pattern in use) |
| Evidence | 2026-12-09, executor 096b: a pattern such as `.+` matches blank text, so the config validation rejects it, and the code then uses the default pattern silently. The antagonist 094 repro for A-7 (`--ticket ../x` with `.+`) was therefore not reproducible. |
| Local mitigation | `isTicketId` rejects `/`, `\`, `.`, `..` and an empty id whatever the pattern. |
| Definitive fix | Report the rejected pattern (a WARN in `maestro doctor` and in `ticket check`) instead of ignoring it. |
| New ticket? | Not decided. |
| Before/after merge | After merge. |
