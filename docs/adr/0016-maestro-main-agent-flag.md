---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-07
---

# ADR 0016 — Maestro as the main agent, activated by an explicit flag

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Spec decision D16 ([spec](../workflow/spec.md), §9, §5.11). The restriction on whom an agent may
delegate to applies only to the main agent (to be verified, L11/L12), and only
the main agent can talk to the human (§9).

## Options evaluated

- **Define `"agent"` in `.claude/settings.json`.** Rejected: it would take over
  ordinary sessions (spec §5.11, §9).
- **Start the Maestro with an explicit flag** (chosen). Ordinary sessions are not
  affected. Cost: the user has to pass the flag; `setup` may suggest an alias
  (§5.11).

## Decision

The Maestro runs as the main agent, started with `claude --agent maestro`, and
`.claude/settings.json` does not define `"agent"`.

## Consequences / trade-offs

- Ordinary sessions in the repository stay as they are (spec §9).
- The Maestro can talk to the human and restrict its delegation (§5.11).
- Open: that `Agent(executor, antagonist)` restricts delegation in the main agent
  is to be verified (§10, L12).

## Validation criteria

- `.claude/settings.json` has no `"agent"` key, in this repository and after
  `setup`.
- A session started with `claude --agent maestro` uses the projected
  `.claude/agents/maestro.md` (Phase 4 of building the kit).

## Contracts and payloads

- Command: `claude --agent maestro`.
- Persisted state: `.claude/agents/maestro.md`; no `"agent"` key in
  `.claude/settings.json`.
