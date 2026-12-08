# FIND-INT-055 — `guard-secrets` refuses quoted text read as an environment dump

| Field | Value |
| --- | --- |
| ID | FIND-INT-055 |
| Status | fixed 2026-12-09 (065, 066, 2.1.78) |
| Target | `resources/hooks/guard-secrets.md`, environment dump check |
| Evidence | 2026-12-08, delegation 061 was refused; maestro probe with synthetic events: a quoted pattern or a here-document body with `env` between two `|` is refused, the same text without that word is allowed. |
| Local mitigation | Write such text with the file edit tool from the start. |
| Definitive fix | Judge only text that a shell would run as a command. |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q43). |
