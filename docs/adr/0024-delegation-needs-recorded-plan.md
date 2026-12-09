---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-09
---

# ADR 0024 — A delegation on a ticket needs a recorded, approved orchestration plan

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.
Extends [ADR 0017](0017-cheapest-model-approved-plan.md).

## Context

ADR 0017 has the human approve an orchestration plan before any delegation, with
the plan recorded in `AUDIT.md`, and leaves open whether a hook can block a
delegation. A rule only in the skills' text can be skipped.

## Options evaluated

- **A hook that refuses the delegation until the record exists** — pros: acts
  before the subagent starts / cons: it can only read what is written, not who
  decided.
- **The skills' text only** — pros: nothing to maintain / cons: nothing stops a
  delegation made without the plan.

## Decision

`guard-delegation-plan` refuses a delegation to a workflow subagent on a ticket
branch until the ticket's `AUDIT.md` records an approved orchestration plan, and
it does not check the model.

## Consequences / trade-offs

- The record is: the last `## Orchestration plan` section, with a table row that
  has no `<placeholder>`, and a last `**Decision:**` line that is the word
  `approved` (any letter case) alone, or followed by `,`, `.`, `;` or `:`, by `—` (which may be
  preceded by spaces), or by a space and then `by`, `on` or `per`. `approved-not`, `approvedish`,
  `approved but not yet` and `not approved` do not count. An `AUDIT.md` that is
  not a regular file counts as unreadable and is never opened.
- A ticket branch without its folder or `AUDIT.md` is refused.
- The agent can write the record itself. The hook cannot tell whether a person
  approved.
- The model is not checked, and the call is not compared with the rows of the
  plan. One approval covers every later delegation on the ticket; an approval
  line that is true but covers other work is not told apart from one for this
  call.
- Only the `Agent` tool and the workflow subagents (`executor` and `antagonist`,
  or the `maestro.subagents` list) are judged. Other agent types, other branches,
  a detached HEAD, a repository outside the project and the workflow off pass.
- The hook depends on `maestro`; when the call fails, the delegation goes through
  with a warning ([ADR 0022](0022-workflow-guards-call-maestro-guard.md)).
- `ticket check` and `doctor`, which ADR 0017 also names, do not check the plan
  yet.

## Validation criteria

- `tests/hooks-guard-delegation-plan.test.ts`: what counts as an approved plan,
  the refusals, every call that passes, and that the model is not checked.

## Contracts and payloads

An event, as the test sends it:

```json
{ "session_id": "s", "cwd": "<worktree>", "tool_name": "Agent",
  "tool_input": { "subagent_type": "executor", "prompt": "brief" } }
```

A plan the hook accepts, from the test:

```markdown
## Orchestration plan

| Agent | Task | Chosen model |
|---|---|---|
| executor | add the guard | sonnet |

**Date:** 2026-01-01
**Decision:** approved
```

A refusal: exit 2, on stderr (`src/guards/run.ts`):

```text
guard-delegation-plan: delegation to <type> refused.
Rule: with workflow.enabled, nothing is delegated on a ticket before AUDIT.md records an approved orchestration plan: under "## Orchestration plan", a filled table row and a "**Decision:**" line that is "approved" alone or is followed by , . ; : or by — (which may be preceded by spaces) or by a space and by, on or per.
Found: <path to AUDIT.md>: <what is missing>.
Do: present the orchestration plan to the person and record their decision in <path to AUDIT.md>; write "approved" only when they approve it.
```
