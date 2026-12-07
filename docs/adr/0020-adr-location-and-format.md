---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0020 — ADR location and format

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Two conflicts ([`QUESTIONS.md`](../CLAUDE-KIT-001/QUESTIONS.md), Q9 and Q10). The source spec put ADRs in
`docs/<ticket>/adr/`, while this repository had decided on one sequential series
in `docs/adr/`. The spec asks for six fields, while the installed
`domain-modeling` skill asks for one paragraph with other status values. This ADR
amends the location of spec decision D9, which introduced an `adr/` subfolder
with atomic ADRs and status ([spec](../workflow/spec.md), §9).

## Options evaluated

Location:

- **`docs/<ticket>/adr/`** (D9). Not chosen: it conflicts with the single series
  already decided, and `docs/agents/domain.md` and the `domain-modeling` skill
  read `docs/adr/` (Q9).
- **`docs/adr/` by default, linked from the ticket** (chosen).

Format:

- **The `domain-modeling` skill's format**: one paragraph, optional status
  `proposed | accepted | deprecated | superseded` (Q10).
- **The spec's six fields with upper-case status** (chosen).

## Decision

ADRs live by default in `docs/adr/` as one sequential `NNNN` series with six
fields and the status `PROPOSED | ACCEPTED | REJECTED | SUPERSEDED`, and a
ticket's `adr/000-index.md` only links to them.

## Consequences / trade-offs

- One place and one number series for the decisions of a project
  ([spec](../workflow/spec.md), §5.3).
- The location can be changed in `.maestro/config.yaml`; the setting does not
  exist yet and belongs to Phase 5 of building the kit, and the Phase 7 ADR
  verification follows it (Q9).
- The format prevails over the installed skill, which is not edited; the kit's
  skills must say so (Phase 4; Q10).
- Paid: each decision takes more writing than one paragraph.
- In this repository, ADRs 0010–0018 were moved to `docs/adr/` and keep their
  numbers.

## Validation criteria

- Every ADR of this ticket is in `docs/adr/` and has `## Status` and the six
  field headings.
- `docs/CLAUDE-KIT-001/adr/` holds only `000-index.md`, and its links resolve.

## Contracts and payloads

Persisted state (spec §5.3):

- File: `docs/adr/NNNN-<slug>.md`.
- Fields: `Context`, `Options evaluated`, `Decision`,
  `Consequences / trade-offs`, `Validation criteria`, `Contracts and payloads`
  (complete and real, or `Not applicable` with the reason).
- Index table of a ticket: `ID | Title | Status | Scope/Component | Link`.
