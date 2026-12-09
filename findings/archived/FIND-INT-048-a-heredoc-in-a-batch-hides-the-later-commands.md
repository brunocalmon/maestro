# FIND-INT-048 — A here-document in a batch hides the later commands from `guard-secrets`

| Field | Value |
| --- | --- |
| ID | FIND-INT-048 |
| Status | fixed 2026-12-08 (059, 2.1.73) |
| Target | `src/hooks/claude-code.ts` (batch join), `resources/hooks/guard-secrets.md` |
| Evidence | 2026-12-08, maestro probe: a batch holding a here-document and then `head` of an env file is allowed. |
| Local mitigation | None. |
| Definitive fix | Join the commands of a batch with a line break. |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q36). |
