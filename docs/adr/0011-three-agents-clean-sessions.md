---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-08
---

# ADR 0011 — Three agents with a clean session per delegation

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

Note: three is the number of roles and the default set of agents. A project can
replace the two subagents with its own
([ADR 0021](0021-subagent-list-replaces-defaults.md)).

## Context

Spec decision D11 ([spec](../workflow/spec.md), §9, §5.4, §7.3, §7.9). A single model playing both
roles in the same context tends to criticize lightly and to approve its own text
in the first round (§7.3). A session that accumulates history inherits
assumptions, bad habits and the defence of its own work (§7.9).

## Options evaluated

- **One model in one context for both roles.** Drawback: shallow self-approval
  (spec §7.3).
- **Reusing or resuming an agent session.** Drawback: it inherits assumptions
  and, for the reviewer, the author's reasoning (§7.9). Resuming a subagent is
  technically possible (§5.11).
- **The previous orchestration with dynamic teams.** Replaced; it tried
  everything at once (§9, D10).
- **Three fixed agents, a new session per delegation** (chosen). Gain: clean
  context (§9). Cost: everything an agent needs has to be written into its
  briefing (§7.9).

## Decision

The workflow has three agents (Maestro, Executor, Antagonist), every delegation
to the Executor or the Antagonist is a new session, and only the Maestro has
memory and talks to the human.

## Consequences / trade-offs

- The role of producing the Wiki, the ADRs and the plan becomes work of the
  Executor, recorded by the Maestro (spec §9).
- Executor and Antagonist do not know or talk to each other; everything goes
  through the Maestro (RNF-14, §7.3).
- Every briefing has to be self-sufficient (§5.10).
- When the Antagonist runs, and what happens when it is optional, is ADR
  [0019](0019-antagonist-mandatory-by-default.md).
- Open: whether a hook can block resuming an agent session (§10, L10), and the
  tool names and frontmatter fields (L11, L12).

## Validation criteria

- `executor` and `antagonist` are registered and projected as subagents
  (Phase 4 and Phase 5 of building the kit).
- Resuming an Executor or Antagonist session is blocked by a hook, or, if a hook
  cannot do it, detected by a check, and the limitation is documented (Phase 6;
  spec §7.9).
- Each briefing in `delegations/` has the seven sections in order (Phase 7).

## Contracts and payloads

Roles (spec §5.4, §5.11, §7.3):

| Agent | Talks to the human | Memory | Writes to the repository |
| --- | --- | --- | --- |
| `maestro` | yes, the only one | yes, the only one | yes |
| `executor` | no | none | yes, within the briefing's scope |
| `antagonist` | no | none | no (read-only) |

Briefing sections, in this order (spec §5.10): `Role`, `Task`,
`Acceptance criteria`, `Context`, `Constraints`, `Verification`,
`Expected output`.

Last line of an Antagonist result (§5.4):
`VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`.
