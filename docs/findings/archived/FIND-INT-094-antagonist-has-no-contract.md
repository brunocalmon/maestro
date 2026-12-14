# FIND-INT-094 — the Antagonist has no contract, so any remark rejects a delivery

| Field | Value |
| --- | --- |
| ID | FIND-INT-094 |
| Status | fixed by CLAUDE-FIX-001, PR 15 (`3f82df4`), ADR 0032 |
| Target | `resources/agents/antagonist/behavior.md` and the delegation skill and templates, maestro 2.1.118 |
| Evidence | `behavior.md`: "find what is wrong", nine open criteria, `APPROVED` only with nine `PASS`. `docs/tickets/CLAUDE-KIT-001/LOGBOOK.md`, entries of 2026-12-13: the human's request and the agreed rule, applied only to the last verification of that ticket. |
| Effect | A minor remark turns a criterion into `WARN`, which costs another round of executor and Antagonist. |
| Local mitigation | Write in the Antagonist's briefing that the verdict fails only on the contract or on a reproduced critical finding. |
| Definitive fix | [ADR 0032](../../adr/0032-antagonist-judges-against-a-contract.md). |
