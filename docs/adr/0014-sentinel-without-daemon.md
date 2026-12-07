---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0014 — Post-merge Sentinel without a daemon

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Spec decision D14 ([spec](../workflow/spec.md), §9, §7.7). After the merge, the deploy to STG/PROD can
show problems that did not appear in DEV; RF-21 asks for a run every 15 minutes
looking for them.

## Options evaluated

- **A daemon (permanent process).** Rejected: the aim is to avoid a permanent
  process (spec §9).
- **A fourth standard agent.** Not chosen: the Sentinel is not one of the three
  standard agents (§7.7). The sources record no further argument.
- **A documented procedure scheduled with Claude Code's own mechanisms**
  (chosen). No process to keep running; each run is a new session (§9).

## Decision

The post-merge Sentinel is a documented procedure, part of the `ticket-verify`
skill with a guide, scheduled every 15 minutes with `/loop` or a Claude Code
scheduled task, with no daemon.

## Consequences / trade-offs

- Gained: no permanent process to operate (spec §9).
- Paid: the Sentinel runs only while someone has scheduled it; it is a procedure,
  not an enforced rule (§7.7).
- It applies to `MODE=FULL`; in `MODE=LOCAL` the post-merge phase does not apply
  (§6).

## Validation criteria

- The `ticket-verify` skill contains the Sentinel as a schedulable procedure
  (Phase 4 of building the kit).
- The operating guide explains how to schedule it (Phase 8).
- No daemon is added to Maestro.

## Contracts and payloads

Not applicable: the decision defines a procedure and how it is scheduled. The
spec defines no request, response, event or persisted state for it.
