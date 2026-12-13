---
ticket: CLAUDE-KIT-001
mode: full
updated: 2026-12-08
---

# ADR index — CLAUDE-KIT-001

The ADRs of this ticket live in [`docs/adr/`](../../../adr/README.md); this folder
holds only this index. Numbering and format: that page.

Status values for an ADR: `PROPOSED | ACCEPTED | SUPERSEDED | REJECTED`. Every ADR starts as `PROPOSED`; only the human moves it to `ACCEPTED`, at the phase gate.

| ID | Title | Status | Scope/Component | Link |
| --- | --- | --- | --- | --- |
| 0010 | Claude-only | ACCEPTED | Product scope | [0010-claude-only.md](../../../adr/0010-claude-only.md) |
| 0011 | Three agents with a clean session per delegation | ACCEPTED | Agent model | [0011-three-agents-clean-sessions.md](../../../adr/0011-three-agents-clean-sessions.md) |
| 0012 | `AUDIT.md` and delegation records, written by the Maestro | ACCEPTED | Ticket Wiki | [0012-audit-and-delegation-records.md](../../../adr/0012-audit-and-delegation-records.md) |
| 0013 | Task status in the front matter of `INDEX.md` | ACCEPTED | Ticket Wiki | [0013-index-front-matter.md](../../../adr/0013-index-front-matter.md) |
| 0014 | Post-merge Sentinel without a daemon | ACCEPTED | Post-merge verification | [0014-sentinel-without-daemon.md](../../../adr/0014-sentinel-without-daemon.md) |
| 0015 | Agent registry projected from `config.yaml` to `.claude/agents/` | ACCEPTED | Agent registry, `setup` | [0015-registry-from-config.md](../../../adr/0015-registry-from-config.md) |
| 0016 | Maestro as the main agent, by explicit flag | ACCEPTED | Session start | [0016-maestro-main-agent-flag.md](../../../adr/0016-maestro-main-agent-flag.md) |
| 0017 | Cheapest model per subagent, with an approved plan | ACCEPTED | Delegation cost | [0017-cheapest-model-approved-plan.md](../../../adr/0017-cheapest-model-approved-plan.md) |
| 0018 | Working agreement: maestro + executor pair, one PR per phase | ACCEPTED | This repository's process | [0018-working-agreement-pair-and-phase-gate.md](../../../adr/0018-working-agreement-pair-and-phase-gate.md) |
| 0019 | Antagonist mandatory by default, optional by configuration | ACCEPTED | Review gate | [0019-antagonist-mandatory-by-default.md](../../../adr/0019-antagonist-mandatory-by-default.md) |
| 0020 | ADR location and format | ACCEPTED | Documentation | [0020-adr-location-and-format.md](../../../adr/0020-adr-location-and-format.md) |
| 0021 | A filled `maestro.subagents` list replaces the default subagents | ACCEPTED | Agent registry, workflow settings | [0021-subagent-list-replaces-defaults.md](../../../adr/0021-subagent-list-replaces-defaults.md) |
| 0022 | Each workflow guard is a hook script that calls `maestro guard` | ACCEPTED | Hooks, workflow guards | [0022-workflow-guards-call-maestro-guard.md](../../../adr/0022-workflow-guards-call-maestro-guard.md) |
| 0023 | `ask` confirms where the permission mode allows it; a push asks in mode local | ACCEPTED | Hooks, push | [0023-ask-decision-and-push-confirmation.md](../../../adr/0023-ask-decision-and-push-confirmation.md) |
| 0024 | A delegation on a ticket needs a recorded, approved orchestration plan | ACCEPTED | Hooks, delegation | [0024-delegation-needs-recorded-plan.md](../../../adr/0024-delegation-needs-recorded-plan.md) |
| 0025 | The task life cycle is a deterministic command, open and close | ACCEPTED | Task life cycle, `maestro task` | [0025-task-life-cycle.md](../../../adr/0025-task-life-cycle.md) |
| 0026 | Product principles stated by the human at the Phase 6 gate | ACCEPTED | Product principles | [0026-product-principles-of-the-phase-6-gate.md](../../../adr/0026-product-principles-of-the-phase-6-gate.md) |
| 0027 | `maestro ticket` starts a ticket, keeps a progress cache and prints the Wayfinder | ACCEPTED | Ticket Wiki, `maestro ticket` | [0027-maestro-ticket-and-progress-index.md](../../../adr/0027-maestro-ticket-and-progress-index.md) |
| 0028 | Structure of the docs wiki, produced and kept by the tool | ACCEPTED | Documentation, `maestro docs`, guards | [0028-docs-wiki-structure.md](../../../adr/0028-docs-wiki-structure.md) |
| 0029 | `ticket check` and `doctor` judge the orchestration plan and the declared models | ACCEPTED | Delegation, `maestro ticket` | [0029-ticket-check-judges-plan-and-model.md](../../../adr/0029-ticket-check-judges-plan-and-model.md) |
| 0030 | `ticket check` judges the records, strictly from a delegation number on | ACCEPTED | Ticket records, `maestro ticket` | [0030-ticket-check-judges-records-with-a-cut-off.md](../../../adr/0030-ticket-check-judges-records-with-a-cut-off.md) |
| 0031 | `ticket check` judges the wiki of the ticket and the repository | ACCEPTED | Ticket Wiki, `maestro ticket` | [0031-ticket-check-judges-the-wiki-and-the-repository.md](../../../adr/0031-ticket-check-judges-the-wiki-and-the-repository.md) |

Sync rule: an ADR status is written in four places: the front matter of the ADR file, its `## Status` section, the table above, and the table in `docs/adr/README.md`. Maestro changes all of them in the same step and records it in `LOGBOOK.md`. The index front matter has no status, because the index is not an ADR.
