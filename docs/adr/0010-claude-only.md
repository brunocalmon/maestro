---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0010 — Claude-only

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Spec decision D10 ([spec](../workflow/spec.md), §9). The previous orchestration (dynamic teams, wider
delegation, model recommendation) tried everything at once (§9, motivation of
D10). It revises D1 (a portable kit, now executed only by Claude Code) and D4
(a single source of rules for Claude Code).

## Options evaluated

- **Keep the previous orchestration** (dynamic teams, wider delegation, model
  recommendation; with it, support for other IDEs, other external agent tools
  and local models). This is what the decision replaces. Recorded drawback: it
  tried everything at once (spec §9). The sources record no argument in favour.
- **Claude Code only** (chosen). The scope is Claude Code (spec §9).

## Decision

Claude Code is the only agent tool and the only model source that Maestro
supports.

## Consequences / trade-offs

- Gained: a narrower scope (spec §9).
- Constraint kept: besides Claude Code, the workflow depends only on open and
  local tools (RNF-01).
- Paid: the `plan`, `run` and `report` commands, the external runtime, the other
  backends and the multi-agent telemetry were removed from scope ([`QUESTIONS.md`](../CLAUDE-KIT-001/QUESTIONS.md), Q6). The
  briefing code of the previous product was removed with them, and the human
  accepted that Phase 4 does not start from it (Q6, correction).

## Validation criteria

- The Claude-only search of the Phase 1 acceptance criteria returns no
  unjustified occurrence
  ([`REQUIREMENTS.md`](../CLAUDE-KIT-001/REQUIREMENTS.md), "Phase 1").
- It still returns none at the Phase 8 and Phase 9 gates (same page).

## Contracts and payloads

Not applicable: this decision limits the scope of the product. It defines no
request, response, event or persisted state.
