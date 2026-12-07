# FIND-INT-038 — Some odd `workflow` values are accepted

| Field | Value |
| --- | --- |
| ID | FIND-INT-038 |
| Status | open, priority low, accepted by the human (Q29) |
| Target | `src/config/workflow.ts` |
| Evidence | 2026-12-08, review 050: `ticket.pattern: ''` (matches anything), `ticket.branch_prefix: a//.b.lock/` (not a valid git ref) and `docs.root: .git/hooks` are accepted. |
| Local mitigation | None. |
| Definitive fix | Refuse them when Phase 6 or 7 starts reading these keys. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
