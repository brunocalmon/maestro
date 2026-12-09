---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-09
---

# ADR 0019 — Antagonist mandatory by default, optional by project configuration

## Status

ACCEPTED on 2026-12-09, by the human, at the Phase 6 gate.

Note: the setting now exists as `workflow.antagonist.mandatory`, default `true`
([ADR 0021](0021-subagent-list-replaces-defaults.md);
[spec](../workflow/spec.md), §5.12), where this record says it does not.

## Context

The source spec requires the Antagonist (RF-10, RF-11), while the working
agreement of this repository
([ADR 0018](0018-working-agreement-pair-and-phase-gate.md)) makes it optional.
The question was whether it is mandatory in the workflow the kit delivers
([`QUESTIONS.md`](../tickets/CLAUDE-KIT-001/QUESTIONS.md), Q7). The human answered on 2026-12-07 that it is, by default, and that the
user must be able to make it optional in the config.

That left open which gates apply when an optional Antagonist is skipped, since
several gates require `APPROVED`
([`QUESTIONS.md`](../tickets/CLAUDE-KIT-001/QUESTIONS.md), Q14).

It also left open whether the human can still close the gate once an optional
Antagonist has run and not approved
([`QUESTIONS.md`](../tickets/CLAUDE-KIT-001/QUESTIONS.md), Q17).

## Options evaluated

- **Mandatory in the spec, with ADR 0018 covering only how this repository builds
  the kit** (recommended in Q7). Reason: the context of ADR 0018 limits its
  reasoning to removals and documentation checked by the test suite. Cost: this
  ticket's own Wiki would not satisfy the planned `ticket check` verification 6
  where the Antagonist was skipped.
- **Optional, as in this repository's working agreement** (the other side of the
  conflict in Q7).
- **Mandatory by default and optional by configuration** (chosen: the human's
  answer to Q7).

## Decision

The Antagonist is mandatory by default, and a project can make it optional in
`.maestro/config.yaml`.

An optional Antagonist runs on risk, ambiguity or the human's request
([`QUESTIONS.md`](../tickets/CLAUDE-KIT-001/QUESTIONS.md), Q16).

When an optional Antagonist is skipped, the human approval alone closes any gate
that requires `APPROVED`, and the Maestro records the skip and its reason in
`AUDIT.md` (Q14).

When the Antagonist is optional, the human may close the gate at any time,
whatever verdict it returned (including `CHANGES_REQUIRED`, `ESCALATE_TO_HUMAN`
or the rounds used up), and `AUDIT.md` records that the verdict was overridden,
with the reason. A mandatory Antagonist is not affected (Q17).

## Consequences / trade-offs

- A new project gets the adversarial review without configuring anything.
- A project that makes it optional runs it only when one of those triggers
  applies ([spec](../workflow/spec.md), §5.4).
- The setting is `workflow.antagonist.mandatory`, delivered in Phase 5 of building
  the kit; the Phase 7 `ticket check` verification of `AUDIT.md` must honour it (Q7).
- Where the Antagonist is skipped, no independent review stands behind the gate:
  it rests on the human approval and the recorded reason.
- Where the verdict of an optional Antagonist is overridden, the gate closes
  without its `APPROVED`: it rests on the human approval and the recorded reason.

## Validation criteria

- Without any configuration, a ticket cannot reach `APPROVED` with no Antagonist
  verdict (Phase 7 of building the kit).
- With the Antagonist made optional in the config, `ticket check` accepts a skip
  recorded in `AUDIT.md` with its reason (Phase 7).
- With the Antagonist made optional in the config, `ticket check` also accepts an
  overridden verdict recorded in `AUDIT.md` with its reason; without that
  setting, it does not (Phase 7).
- The schema accepts the setting and an old config without it keeps the default
  (Phase 5).

## Contracts and payloads

The setting in `.maestro/config.yaml`, read by `src/config/workflow.ts`, with its
default:

```yaml
workflow:
  antagonist:
    mandatory: true
```
