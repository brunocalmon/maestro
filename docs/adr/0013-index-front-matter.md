---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0013 — Task status in the front matter of `INDEX.md`

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Spec decision D13 ([spec](../workflow/spec.md), §9, §5.2). The state of a task has to be readable by a
machine and by a human, and only the human approves the move from `ANALYSIS` to
`APPROVED` (§9).

## Options evaluated

The sources record no alternative to this decision.

## Decision

The state of a ticket is the `status` field in the YAML front matter of its
`INDEX.md`, following `DRAFT → ANALYSIS → APPROVED → IMPLEMENTING → VERIFYING →
DONE`, with `BLOCKED` reachable from any state, and only the human moves
`ANALYSIS → APPROVED`.

## Consequences / trade-offs

- Gained: hooks and checks can read the state (planned in Phase 6 and Phase 7 of
  building the kit).
- The `status` field is a record that belongs to the Maestro (spec §5.2).
- Paid: the field is kept by hand until those checks exist, and a file field
  does not by itself show who changed it.

## Validation criteria

- The front matter of `INDEX.md` is valid and `status` agrees with the state
  machine (Phase 7 of building the kit).
- With an active ticket, edits outside `docs/` and `how-to/` are blocked while
  `status` is before `APPROVED` (Phase 6).

## Contracts and payloads

Persisted state (spec §5.2):

```yaml
---
ticket: ABC-123
mode: full            # full | local
status: ANALYSIS      # DRAFT | ANALYSIS | APPROVED | IMPLEMENTING | VERIFYING | DONE | BLOCKED
updated: 2026-12-06
---
```
