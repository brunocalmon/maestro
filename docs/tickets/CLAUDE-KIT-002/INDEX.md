---
ticket: CLAUDE-KIT-002
mode: full
status: VERIFYING
updated: 2026-12-13
---

# CLAUDE-KIT-002 — a config that stays current

> Every page of this Wiki is linked here with a description; a page outside this table counts as nonexistent.

**Task status:** `VERIFYING`. Implementation approved; delivery in verification.
**MODE:** FULL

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
| [Evidence](EVIDENCE.md) | End-to-end runs of the built binary and the hook |
| [Logbook](LOGBOOK.md) | Immutable diary of actions, results and decisions |
| [Audit](AUDIT.md) | Orchestration plan and audit verdicts |
| [Delegations](delegations/000-README.md) | Briefings and results of each delegation |
| [Next session](NEXT-SESSION.md) | The prompt for the next session |

## Status

`DRAFT → ANALYSIS → APPROVED → IMPLEMENTING → VERIFYING → DONE`, plus `BLOCKED` (reachable from any state; the previous status goes to `LOGBOOK.md` and is restored only on the human's word).
**Only the human** moves `ANALYSIS → APPROVED`. The `status` field belongs to the Maestro.
