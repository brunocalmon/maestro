---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0012 — `AUDIT.md` and delegation records, written by the Maestro

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Spec decision D12 ([spec](../workflow/spec.md), §9, §5.2, §7.9). The Antagonist is read-only, and the
memory that the agents do not have needs to be recorded (§9).

## Options evaluated

The sources record no alternative to this decision.

## Decision

The Maestro writes every briefing and result to the ticket's `delegations/`
folder and every verdict to the ticket's `AUDIT.md`.

## Consequences / trade-offs

- The memory the agents lack is recorded and auditable (spec §7.9).
- The records always belong to the Maestro; content pages can be written by the
  Executor or the Maestro (§5.2).
- The ticket Wiki may have pages beyond the required ones, as long as all are
  linked in `INDEX.md` (§5.2; design D-8 in §9).
- Paid: the Maestro has these records to write for every delegation.

## Validation criteria

- Every `NNN-<role>-brief.md` has its `NNN-<role>-result.md` (Phase 7 of
  building the kit).
- `AUDIT.md` has one section per round with the nine criteria and a verdict
  line, and records each skip of an optional Antagonist (spec §5.2; Phase 7).
- `AUDIT.md` has the approved orchestration plan before the first delegation
  (Phase 7).

## Contracts and payloads

Persisted state (spec §5.2):

- `docs/<ticket-id>/delegations/NNN-<role>-brief.md` and
  `NNN-<role>-result.md`; `NNN` is sequential per ticket and `<role>` is
  `executor` or `antagonist`.
- `docs/<ticket-id>/AUDIT.md`: a `## Orchestration plan` section; one
  `## Round N` section per round, with the table of the nine criteria and a
  `VERDICT: ...` line; each skip of an optional Antagonist with its reason.
