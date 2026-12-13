---
author: bcalmon
participants: [bcalmon, maestro]
date: 2026-12-13
ticket: CLAUDE-FIX-001
status: closed, outcome in ADR 0032 and ADR 0033
---

# Discussion — what the Antagonist may fail a delivery for, and how the fix reaches a project

## Question

During CLAUDE-KIT-001 the human asked that the Antagonist stop rejecting
everything. The agreement was recorded only in that ticket's `LOGBOOK.md`
(2026-12-13): an explicit contract before the executor works; the verdict fails
on the contract or on a critical finding and lists the rest as observations. The
human asked for it to be fixed before ticket 2 starts.

## Positions

- A (recommended): keep the table of 9 criteria, judged only against the
  contract. `ticket check` does not change.
- B: one row per contract item. Closer to the request, but it rewrites `C6` and
  needs a cut-off date for older records.

The maestro also proposed to fix FIND-INT-093 in the same ticket, because
without it the new rule never reaches the skills and templates of an installed
project.

## Outcome

The human approved the ticket with position A on 2026-12-13, in the chat session.
