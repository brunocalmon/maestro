# Architecture decision records

The ADRs of this project. The rules below are decided in
[ADR 0020](0020-adr-location-and-format.md) and described in the
[workflow spec](../workflow/spec.md), §5.3.

## Index

| ID | Title | Status | Scope/Component | Link |
| --- | --- | --- | --- | --- |
| 0010 | Claude-only | ACCEPTED | Product scope | [0010-claude-only.md](0010-claude-only.md) |
| 0011 | Three agents with a clean session per delegation | ACCEPTED | Agent model | [0011-three-agents-clean-sessions.md](0011-three-agents-clean-sessions.md) |
| 0012 | `AUDIT.md` and delegation records, written by the Maestro | ACCEPTED | Ticket Wiki | [0012-audit-and-delegation-records.md](0012-audit-and-delegation-records.md) |
| 0013 | Task status in the front matter of `INDEX.md` | ACCEPTED | Ticket Wiki | [0013-index-front-matter.md](0013-index-front-matter.md) |
| 0014 | Post-merge Sentinel without a daemon | ACCEPTED | Post-merge verification | [0014-sentinel-without-daemon.md](0014-sentinel-without-daemon.md) |
| 0015 | Agent registry projected from `config.yaml` to `.claude/agents/` | ACCEPTED | Agent registry, `setup` | [0015-registry-from-config.md](0015-registry-from-config.md) |
| 0016 | Maestro as the main agent, by explicit flag | ACCEPTED | Session start | [0016-maestro-main-agent-flag.md](0016-maestro-main-agent-flag.md) |
| 0017 | Cheapest model per subagent, with an approved plan | ACCEPTED | Delegation cost | [0017-cheapest-model-approved-plan.md](0017-cheapest-model-approved-plan.md) |
| 0018 | Working agreement: maestro + executor pair, one PR per phase | ACCEPTED | This repository's process | [0018-working-agreement-pair-and-phase-gate.md](0018-working-agreement-pair-and-phase-gate.md) |
| 0019 | Antagonist mandatory by default, optional by configuration | ACCEPTED | Review gate | [0019-antagonist-mandatory-by-default.md](0019-antagonist-mandatory-by-default.md) |
| 0020 | ADR location and format | ACCEPTED | Documentation | [0020-adr-location-and-format.md](0020-adr-location-and-format.md) |
| 0021 | A filled `maestro.subagents` list replaces the default subagents | ACCEPTED | Agent registry, workflow settings | [0021-subagent-list-replaces-defaults.md](0021-subagent-list-replaces-defaults.md) |
| 0022 | Each workflow guard is a hook script that calls `maestro guard` | ACCEPTED | Hooks, workflow guards | [0022-workflow-guards-call-maestro-guard.md](0022-workflow-guards-call-maestro-guard.md) |
| 0023 | `ask` confirms where the permission mode allows it; a push asks in mode local | ACCEPTED | Hooks, push | [0023-ask-decision-and-push-confirmation.md](0023-ask-decision-and-push-confirmation.md) |
| 0024 | A delegation on a ticket needs a recorded, approved orchestration plan | ACCEPTED | Hooks, delegation | [0024-delegation-needs-recorded-plan.md](0024-delegation-needs-recorded-plan.md) |
| 0025 | The task life cycle is a deterministic command, open and close | ACCEPTED | Task life cycle, `maestro task` | [0025-task-life-cycle.md](0025-task-life-cycle.md) |
| 0026 | Product principles stated by the human at the Phase 6 gate | ACCEPTED | Product principles | [0026-product-principles-of-the-phase-6-gate.md](0026-product-principles-of-the-phase-6-gate.md) |
| 0027 | `maestro ticket` starts a ticket, keeps a progress cache and prints the Wayfinder | ACCEPTED | Ticket Wiki, `maestro ticket` | [0027-maestro-ticket-and-progress-index.md](0027-maestro-ticket-and-progress-index.md) |
| 0028 | Structure of the docs wiki, produced and kept by the tool | ACCEPTED | Documentation, `maestro docs`, guards | [0028-docs-wiki-structure.md](0028-docs-wiki-structure.md) |
| 0029 | `ticket check` and `doctor` judge the orchestration plan and the declared models | ACCEPTED | Delegation, `maestro ticket` | [0029-ticket-check-judges-plan-and-model.md](0029-ticket-check-judges-plan-and-model.md) |
| 0030 | `ticket check` judges the records, strictly from a delegation number on | ACCEPTED | Ticket records, `maestro ticket` | [0030-ticket-check-judges-records-with-a-cut-off.md](0030-ticket-check-judges-records-with-a-cut-off.md) |
| 0031 | `ticket check` judges the wiki of the ticket and the repository | ACCEPTED | Ticket Wiki, `maestro ticket` | [0031-ticket-check-judges-the-wiki-and-the-repository.md](0031-ticket-check-judges-the-wiki-and-the-repository.md) |
| 0032 | The Antagonist fails a delivery only on its contract or on a critical finding | ACCEPTED | Review gate | [0032-antagonist-judges-against-a-contract.md](0032-antagonist-judges-against-a-contract.md) |
| 0033 | `setup` refreshes a delivered template, runbook or skill that nobody edited | ACCEPTED | Setup | [0033-setup-refreshes-unedited-templates.md](0033-setup-refreshes-unedited-templates.md) |
| 0034 | The skill projection writes only where the delivery may write | ACCEPTED | Setup | [0034-skill-projection-writes-like-the-delivery.md](0034-skill-projection-writes-like-the-delivery.md) |
| 0035 | `maestro config sync` fills the empty `project` values it can detect | PROPOSED | `maestro config` | [0035-config-sync-fills-empty-project-values.md](0035-config-sync-fills-empty-project-values.md) |
| 0036 | `maestro context` reports the drift of the config and writes nothing | PROPOSED | `maestro context` | [0036-context-reports-config-drift.md](0036-context-reports-config-drift.md) |
| 0037 | A `session-start` hook gives `maestro context` to the maestro session | PROPOSED | Hooks | [0037-session-start-hook-gives-context-to-the-maestro.md](0037-session-start-hook-gives-context-to-the-maestro.md) |

An ADR's status is written in its front matter, in its `## Status` section, in
this table and, for a ticket's ADRs, in the ticket's `adr/000-index.md`. Change
all of them in the same step.

## Numbering

- One sequential `NNNN` series for the whole project, one `NNNN-<slug>.md` file
  per decision.
- ADRs 0010–0018 keep the numbers they had before they moved here. The next ADR
  is `0038`.

## Format

Title: `# ADR NNNN — <title>`. A `## Status` section, then the six fields:

| Section | Content |
| --- | --- |
| `## Context` | The specific problem of this decision |
| `## Options evaluated` | Real alternatives with pros and cons |
| `## Decision` | One precise and verifiable sentence |
| `## Consequences / trade-offs` | What is gained, what is paid |
| `## Validation criteria` | How to prove the decision was implemented |
| `## Contracts and payloads` | Complete and real request, response, events and persisted state; or `Not applicable`, with the reason |

This format prevails over the one in the installed `domain-modeling` skill.

## Status values

| Status | Meaning (spec §5.3) |
| --- | --- |
| `PROPOSED` | Drafted, not yet accepted |
| `ACCEPTED` | Approved by the Maestro (9 × `PASS`) and the human; with a skipped Antagonist, by the human (spec §5.4) |
| `REJECTED` | Rejected by the human |
| `SUPERSEDED` | Replaced by a newer ADR |

## Decision identifiers

The spec numbers its decisions `D1…D17` (§9). The design used its own `D-N`
numbers. D10–D17 have one ADR each. D1–D9 have no ADR file; they are recorded in
spec §9, and ADR 0020 amends the location set by D9.

| Design | Spec | ADR |
| --- | --- | --- |
| D-10 | D10 | [0010](0010-claude-only.md) |
| D-6, D-7 | D11 | [0011](0011-three-agents-clean-sessions.md) |
| D-3, D-8 | D12 | [0012](0012-audit-and-delegation-records.md) |
| D-4 | D13 | [0013](0013-index-front-matter.md) |
| D-5 | D14 | [0014](0014-sentinel-without-daemon.md) |
| D-9 | D15 | [0015](0015-registry-from-config.md) |
| D-11 | D16 | [0016](0016-maestro-main-agent-flag.md) |
| D-12 | D17 | [0017](0017-cheapest-model-approved-plan.md) |

ADRs 0018–0034 have no spec or design number; ADR 0021 extends D15, ADR 0024
extends ADR 0017, ADR 0029 extends ADRs 0017 and 0024, ADR 0030 extends ADR 0029,
ADR 0031 was split from ADR 0030, and ADR 0026 only records principles.
