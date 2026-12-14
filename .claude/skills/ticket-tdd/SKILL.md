---
name: ticket-tdd
description: "Implementation cycle of a ticket: RED with real data, minimal GREEN, local container validation and audit. Use once the ticket is APPROVED."
---

# ticket-tdd

Follow [the workflow rules](../delegate/workflow-rules.md). For the red-green loop, read and follow `.claude/skills/tdd/SKILL.md`; where it differs from the data rules below, these prevail. If it is absent, tell the human and follow the steps below.

## When to use

`status` is `APPROVED` (or `IMPLEMENTING`) and the ADRs are `ACCEPTED`.

## Gates

- Do not start without the human's `APPROVED`.
- No production code before a test that fails for the right reason.
- Test data: captured real data first (anonymize only PII, keeping format and type). With no history, canonical fixtures that match the ADR schema completely (valid UUID v4, ISO-8601 timestamps, full payload).
- No mocks of infrastructure or integrations: Testcontainers, WireMock or contract-faithful stubs.

## Steps

1. Cold Start. Set `status: IMPLEMENTING`.
2. Agree the test seams with the human; the delegated agent cannot ask.
3. With `delegate`, have the executor, per behavior: write the RED test and show it failing for the right reason; write the minimal GREEN; run it in a local container with real data (commands in `how-to/`). It returns the full outputs. Give `.claude/skills/tdd/SKILL.md` (if present) and the data rules in the briefing.
4. Record the evidence (RED failure, GREEN run, container validation) in `LOGBOOK.md`.
5. With `delegate`, have the antagonist validate RED and GREEN against 9 criteria you declare in the briefing (for example: RED fails for the right reason, GREEN is minimal, real data and no mocks). If it is skipped (optional only, see the rules), the human's approval closes this gate: get it and record the skip.
   `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`.
6. Record the verdict in `AUDIT.md`. `CHANGES_REQUIRED`: new executor briefing with the points. At most 3 rounds since the delivery's last approved round, then the human.
7. A contract that turns out wrong is not changed silently: record a finding and take it to the human; on their word, set `status: ANALYSIS` and return to `ticket-analyze`.

## Exit criterion

Tests green, validated in the local container, evidence in `LOGBOOK.md`, verdict (or skip/override) in `AUDIT.md`.

## End

Close with the Wayfinder block, then the next-session prompt (format in the workflow rules). Usual next skill: `ticket-verify`.
