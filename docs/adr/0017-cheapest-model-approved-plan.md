---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0017 — Cheapest model per subagent, with an approved orchestration plan

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Spec decision D17 ([spec](../workflow/spec.md), §9, §5.10, RF-28, RNF-15). Delegation cost has to be
controlled: a larger model is used only at the human's explicit request (§9).

## Options evaluated

- **Enforce the plan with a blocking hook.** Left optional; feasibility to be
  verified (spec §5.10, L11).
- **Enforce it with `ticket check` and `doctor`** (chosen, §5.10).

The sources record no alternative to the rule on models and plan itself.

## Decision

Every subagent uses the cheapest model that can handle its task (defaults
`executor: sonnet`, `antagonist: sonnet`, `maestro: inherit`), and no delegation
happens before the human approves an orchestration plan with its escalation
table.

## Consequences / trade-offs

- Gained: cost is controlled and the choice of model is visible (spec §9).
- Paid: one approval per task before the first delegation, and a new approval
  when the plan changes model or cost (§5.10).
- The values are explicit in the config, not implied
  ([`QUESTIONS.md`](../CLAUDE-KIT-001/QUESTIONS.md), Q5). They are not there yet.
- Open: model aliases are to be verified (§10, L11).

## Validation criteria

- `AUDIT.md` has the approved plan, with date and decision, before the first
  delegation (spec §5.10).
- `ticket check` and `doctor` fail when a delegation has no approved plan, or a
  model above the default has no recorded approval (Phase 7 of building the
  kit).

## Contracts and payloads

Persisted state: the `## Orchestration plan` section of `AUDIT.md`, with date,
decision and this table (spec §5.10):

| Agent | Task | Stipulated context | Chosen model | Recommended model | Justification |
| --- | --- | --- | --- | --- | --- |
