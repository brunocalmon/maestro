---
ticket: CLAUDE-KIT-001
mode: full
status: VERIFYING
checks_from: 123
updated: 2026-12-13
---

# CLAUDE-KIT-001 — Claude-only workflow kit

Task wiki for the Maestro Claude-only migration and the agentic workflow kit.
Status is advanced by the maestro agent; only the human moves `ANALYSIS → APPROVED`.
Mode `full` was chosen by the human (see QUESTIONS.md, Q1): maestro delivers everything,
opens the PR and notifies the human when it is ready for review on GitHub.

## Pages

| Page | Purpose |
| --- | --- |
| [OVERVIEW.md](OVERVIEW.md) | Problem, scope, and the declared scope of the task |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Functional and non-functional requirements (links to the spec) and the acceptance criteria per phase |
| [ARCHITECTURE.md](ARCHITECTURE.md) | The 3-agent model, what exists today, and where the target design is |
| [METHODOLOGY.md](METHODOLOGY.md) | Work method: maestro × executor × antagonist, gates, 9 criteria |
| [adr/000-index.md](adr/000-index.md) | Index of this ticket's ADRs, which live in [`docs/adr/`](../../adr/README.md) |
| [QUESTIONS.md](QUESTIONS.md) | Grilling questions and answers |
| [FINDINGS.md](FINDINGS.md) | Findings raised during this ticket (links to `docs/findings/internal/`) |
| [REFERENCES.md](REFERENCES.md) | Sources: spec ([`docs/workflow/`](../../workflow/spec.md)), code, Claude Code documentation |
| [LOGBOOK.md](LOGBOOK.md) | Append-only log: date, commands, results, decisions |
| [AUDIT.md](AUDIT.md) | Orchestration plan and antagonist verdicts per round |
| [delegations/](delegations/) | Briefings and results (`NNN-<role>-brief.md` / `NNN-<role>-result.md`) |
| [delegations/000-README.md](delegations/000-README.md) | File names, briefing contract and rules of the delegation records |
| [FINAL-REPORT.md](FINAL-REPORT.md) | Final report: verdict, evidence, effects and what is left |
| [NEXT-SESSION.md](NEXT-SESSION.md) | The prompt for the next session |
| [ISSUE-DRAFT-records-index.md](ISSUE-DRAFT-records-index.md) | Body of GitHub issue #9 (records index); nothing in it is decided |
| [baseline-verify.txt](baseline-verify.txt) | Raw output of `npm run verify` taken in Phase 0 (baseline) |
| [e2e-phase9.txt](e2e-phase9.txt) | Phase 9 end-to-end runs, empty and existing project |
| [phase1-search-phase9.txt](phase1-search-phase9.txt) | Phase 9 output of the Phase 1 search |

## Status

`DRAFT → ANALYSIS → APPROVED → IMPLEMENTING → VERIFYING → DONE`, plus `BLOCKED` (reachable from any state; the previous status goes to `LOGBOOK.md` and is restored only on the human's word).
**Only the human** moves `ANALYSIS → APPROVED`. The `status` field belongs to the Maestro.
