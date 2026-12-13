---
author: bcalmon
participants: [bcalmon, maestro]
date: 2026-12-12
ticket: CLAUDE-KIT-001
status: closed, outcome in ADR 0030
---

# Discussion — how strict the checks of criterion 9 are on older records

## Question

The human chose to implement the 14 checks of the task prompt (FIND-INT-091).
Records made before them would not pass: of 115 briefs, 84 had the 7 sections.
With `FAIL` everywhere, this ticket could not pass `ticket check`.

## Positions

- A (recommended): `FAIL` as asked, from a delegation number recorded in the
  ticket; `WARN` for what came before.
- B: the format checks only `WARN`.

Rewriting old records so that they pass was not recommended. With A the maestro
also proposed: check 4 reads the ADRs in `docs/adr/`, where they live; check 9
reads a `## Scope` section of `OVERVIEW.md` and warns without it; the MCP tools
of the prompt go to ticket 2, since criterion 9 does not name them.

## Outcome

The human approved the plan with option A on 2026-12-12, in the chat session.
