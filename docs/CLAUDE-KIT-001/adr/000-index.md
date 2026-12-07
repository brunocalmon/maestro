---
ticket: CLAUDE-KIT-001
mode: full
updated: 2026-12-06
---

# ADR index — CLAUDE-KIT-001

Status values for an ADR: `PROPOSED | ACCEPTED | SUPERSEDED | REJECTED`. Every ADR starts as `PROPOSED`; only the human moves it to `ACCEPTED`, at the phase gate.

One decision per file. The file name is `NNNN-<slug>.md`; `NNNN` is the spec decision number padded to four digits.

| ADR file | Decision | Spec | Status |
| --- | --- | --- | --- |
| [0010-claude-only.md](0010-claude-only.md) | Claude-only | D10 | PROPOSED |
| [0011-three-agents-clean-sessions.md](0011-three-agents-clean-sessions.md) | Three agents with clean sessions | D11 | PROPOSED |
| [0012-audit-and-delegation-records.md](0012-audit-and-delegation-records.md) | AUDIT and delegation records | D12 | PROPOSED |
| [0013-index-front-matter.md](0013-index-front-matter.md) | Wiki front matter | D13 | PROPOSED |
| [0014-sentinel-without-daemon.md](0014-sentinel-without-daemon.md) | Sentinel without a daemon | D14 | PROPOSED |
| [0015-registry-from-config.md](0015-registry-from-config.md) | Registry from config to `.claude/agents/` | D15 | PROPOSED |
| [0016-maestro-main-agent-flag.md](0016-maestro-main-agent-flag.md) | maestro as main agent, by explicit flag | D16 | PROPOSED |
| [0017-cheapest-model-approved-plan.md](0017-cheapest-model-approved-plan.md) | Cheapest model, with an approved plan | D17 | PROPOSED |
| [0018-working-agreement-pair-and-phase-gate.md](0018-working-agreement-pair-and-phase-gate.md) | Working agreement: maestro + executor pair, one PR per phase | process (not a spec D-number) | PROPOSED |

Sync rule: an ADR status is written in three places: the front matter of the ADR file, its `## Status` section, and the table above. Maestro changes all three in the same step and records it in `LOGBOOK.md`. The index front matter has no status, because the index is not an ADR.

The mapping above is one-to-one with spec D10–D17. The spec text is not in the repository; the full mapping is copied to `docs/adr/README.md` in Phase 3.
