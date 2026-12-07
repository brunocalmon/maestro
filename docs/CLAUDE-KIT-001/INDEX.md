---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-06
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
| [REQUIREMENTS.md](REQUIREMENTS.md) | Functional and non-functional requirements (links to the spec) |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Target architecture and the 3-agent model (placeholder; filled in Phase 3) |
| [METHODOLOGY.md](METHODOLOGY.md) | Work method: maestro × executor × antagonist, gates, 9 criteria |
| [adr/000-index.md](adr/000-index.md) | ADR index: one file per decision, D10–D17 |
| [QUESTIONS.md](QUESTIONS.md) | Grilling questions and answers |
| [FINDINGS.md](FINDINGS.md) | Findings raised during this ticket (links to `findings/internal/`) |
| [REFERENCES.md](REFERENCES.md) | Sources: spec, code, Claude Code documentation |
| [LOGBOOK.md](LOGBOOK.md) | Append-only log: date, commands, results, decisions |
| [AUDIT.md](AUDIT.md) | Orchestration plan and antagonist verdicts per round |
| [delegations/](delegations/) | Briefings and results (`NNN-<role>-brief.md` / `NNN-<role>-result.md`) |
| [baseline-verify.txt](baseline-verify.txt) | Raw output of `npm run verify` taken in Phase 0 (baseline) |
