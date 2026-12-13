---
name: ticket-analyze
description: "Analysis cycle of a ticket: wiki and atomic ADRs written, audited and approved by the human. Use after ticket-init, before any code."
---

# ticket-analyze

Follow [the workflow rules](../delegate/workflow-rules.md).

## When to use

The ticket wiki exists and `status` is `DRAFT` or `ANALYSIS`.

## Gates

- No code until the analysis is approved.
- Antagonist `APPROVED` **and** human approval (skip or override only as in the rules).
- **Only the human** moves `status` from `ANALYSIS` to `APPROVED`.

## Steps

1. Cold Start. Set `status: ANALYSIS`.
2. Grill the human (read and follow `.claude/skills/grilling/SKILL.md`; if absent, tell them and ask one question at a time) until no doubt remains; consolidate the answers in the wiki. A proposal that may become an ADR is an RFC: `maestro docs new rfc <slug> --ticket <ticket-id>`, `status: open` until the human sets `accepted` or `rejected`. A conversation with a decision that becomes no ADR is a discussion: `maestro docs new discussion <slug> --ticket <ticket-id>`. When the grilling explored options, record them with `maestro docs new brainstorm <slug> --ticket <ticket-id>`.
3. With `delegate`, have the executor write the wiki pages (`OVERVIEW`, `REQUIREMENTS`, `ARCHITECTURE`, `METHODOLOGY`, `REFERENCES` and the others needed), one ADR per decision as `PROPOSED` that cites its origin (a link to its RFC or discussion), and `adr/000-index.md`. Put the ADR format and documentation conventions in the briefing.
4. With `delegate`, have the antagonist validate that artifact with the default 9 criteria of `<docs-root>/tickets/_template/delegations/briefing.md`. If it is skipped (optional only, see the rules), record the skip and go to step 7.
   `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`.
5. Record the verdict in `AUDIT.md` and decide:
   - any `FAIL`: new executor briefing carrying the points to change;
   - `ESCALATE_TO_HUMAN`, or 3 rounds without `APPROVED` since the delivery's last approved round: take it to the human and wait;
   - no `FAIL`: go on, and list the `WARN`s for the human, who decides whether to treat them.
6. Every call is a clean session; never resume one.
7. Present the wiki and ADRs to the human, who checks the sources, the decisions and whether this is the right change.
8. On approval: the human moves `status` to `APPROVED` (or tells you to write their decision), set the approved ADRs to `ACCEPTED` and the rejected ones to `REJECTED`, in the files and the index, and the `status` of each origin RFC to match. Record it in `LOGBOOK.md`, with its `Records:` line listing the RFCs, discussions and ADRs written.

## Exit criterion

`status: APPROVED` by the human, ADRs `ACCEPTED`, verdict (or skip/override) in `AUDIT.md`.

## End

Close with the Wayfinder block, then the next-session prompt (format in the workflow rules). Usual next skill: `ticket-tdd`.
