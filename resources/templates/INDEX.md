---
ticket: <TICKET-ID>
mode: local           # full | local, as the human chose
status: DRAFT         # DRAFT | ANALYSIS | APPROVED | IMPLEMENTING | VERIFYING | DONE | BLOCKED
type: other           # new-task | other; new-task requires a PRD (docs/prds/) linked here; absent means no PRD check
updated: <YYYY-MM-DD>
---

# <TICKET-ID> — <short title>

> **Agent:** copy `<docs-root>/tickets/_template/` to `<docs-root>/tickets/<ticket-id>/` (`workflow.docs.root`, default `docs`), set `mode` to the human's choice (offer `workflow.mode`, default `local`) and replace every `<...>` placeholder.
> Every page of this Wiki is linked here with a description; a page outside this table counts as nonexistent.

**Task status:** <1–2 sentences, consistent with `status` above>
**MODE:** <FULL | LOCAL>

## Pages

| Page | Description |
|---|---|
| [Overview](OVERVIEW.md) | Business context, problem, goal, scope, non-scope, acceptance criteria |
| [Requirements](REQUIREMENTS.md) | Functional and non-functional requirements, business rules, edge cases |
| [Architecture](ARCHITECTURE.md) | High-level design, flows, impacted components, contracts |
| [Methodology](METHODOLOGY.md) | Methodologies and patterns used in this task |
| [Decisions](adr/000-index.md) | Index of the ADRs of this ticket |
| [Questions](QUESTIONS.md) | Questions, answers, assumptions, code review history |
| [Findings](FINDINGS.md) | Findings, out-of-scope bugs, follow-ups, unrelated errors |
| [References](REFERENCES.md) | PRDs, RFCs, related tickets, runbooks |
| [Logbook](LOGBOOK.md) | Immutable diary of actions, results and decisions |
| [Audit](AUDIT.md) | Orchestration plan and audit verdicts |
| [Delegations](delegations/000-README.md) | Briefings and results of each delegation |
| [Next session](NEXT-SESSION.md) | The prompt for the next session |

## Status

`DRAFT → ANALYSIS → APPROVED → IMPLEMENTING → VERIFYING → DONE`, plus `BLOCKED` (reachable from any state; the previous status goes to `LOGBOOK.md` and is restored only on the human's word).
**Only the human** moves `ANALYSIS → APPROVED`. The `status` field belongs to the Maestro.
