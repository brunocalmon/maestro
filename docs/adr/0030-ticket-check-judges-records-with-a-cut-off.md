---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# ADR 0030 — `ticket check` judges the records, strictly from a delegation number on

## Status

ACCEPTED on 2026-12-12 by the human: the cut-off, option A of the
[discussion](../discussions/2026-12-12-record-checks-severity.md), which is the
origin. The details under "Settled while implementing" were not put to the human.
Extends [ADR 0029](0029-ticket-check-judges-plan-and-model.md) for a ticket with
the `checks_from` key.

Changed on 2026-12-13, approved by the human: the 3-round limit of `C6` counts the
rounds of a delivery since its last approved round, not over the whole ticket,
where sound rounds failed once a delivery came back (`split_prs`, a reopened
analysis).

Addresses checks 6 and 11 to 14 of FIND-INT-091 (see
[FINDINGS.md](../tickets/CLAUDE-KIT-001/FINDINGS.md)); checks 1 to 5 and 7 to 10
are [ADR 0031](0031-ticket-check-judges-the-wiki-and-the-repository.md).

## Context

Global acceptance criterion 9 of
[REQUIREMENTS.md](../tickets/CLAUDE-KIT-001/REQUIREMENTS.md) asks for the 14
checks of the task prompt. None looked at the verdict rounds, the briefings, the
results or the form of the orchestration plan. Records made before the checks do
not pass them: with `FAIL` everywhere, this ticket could not pass `ticket check`.

## Options evaluated

- **`FAIL` from a delegation number recorded in the ticket, `WARN` before it** —
  pros: new records are held to the rule, old ones stay visible and unchanged /
  cons: the ticket declares its own cut-off.
- **The format checks only `WARN`** — pros: no cut-off to keep / cons: nothing
  new ever fails.
- **Rewrite the old records so that they pass** — pros: one level for all / cons:
  changes what was recorded; not recommended.

## Decision

`ticket check` gets the steps `C6`, `C11`, `C12`, `C13` and `C14`, which are
`FAIL`, except that `checks_from: <N>` in the front matter of the ticket's
`INDEX.md` makes a record of a delegation numbered below N a `WARN`.

Accepted by the human: the cut-off above (from N on, and without the key, `FAIL`).

Settled while implementing:

The cut-off:

- A valid value is a positive integer, quoted or not. Any other value is a
  `WARN C0`, and everything is judged strictly.
- A round of `AUDIT.md` is old when its heading cites delegations (`delegation
  047`, `delegations 074, 076` or `step 108`) and all of them are below N. A
  heading that cites none is judged strictly.
- What concerns the plan as a whole (its columns and date, and `D1`) is a `WARN`
  only while every delegation record is below N. The order of plan and first
  delegation is a `WARN` when that first record is below N.
- One `FAIL` line and one `WARN` line per step at most. A `WARN` lists five names
  and counts the rest; a `FAIL` lists all, with what is wrong.

`C6`, the rounds:

- A round is a `## Round <number>` section; `###` headings and fenced text are not
  read.
- It needs a table with a `Result` column and the rows 1 to 9, each `PASS`, `WARN`
  or `FAIL`, and a `VERDICT:` line with `APPROVED`, `CHANGES_REQUIRED` or
  `ESCALATE_TO_HUMAN`; `APPROVED` only with 9 `PASS`.
- A delivery is what the heading names after the number, in
  `## Round <N> — <delivery>`: the words up to a `:` or a `(`, in any letter case.
  Rounds that name none are one delivery. Round numbers run on across the ticket
  (the `delegate` skill), so they do not say where a delivery starts.
- The limit counts the rounds of a delivery since its last approved round: a
  sound round (table and verdict as above) that ends `VERDICT: APPROVED` restarts
  the round numbers, the cited antagonist delegations and the escalation of that
  delivery. An `APPROVED` round that is not sound restarts nothing.
- Since then, a delivery has as many rounds as the distinct round numbers of its
  headings, or the distinct antagonist delegations of `delegations/` that they
  cite, whichever is more. Above 3, an earlier round counted with them must say
  `ESCALATE_TO_HUMAN`.
- `status` `APPROVED`, `IMPLEMENTING`, `VERIFYING` or `DONE` needs a round whose
  verdict is `APPROVED`, and the last round of each delivery to be `APPROVED`,
  unless `workflow.antagonist.mandatory` is `false`. With `checks_from`, the
  unapproved last round of an old delivery is a `WARN`, and so is the absence of
  any approved round when there is at least one round and all are old.

`C11` to `C13`, the records of `delegations/`:

- A briefing is `NNN-<role>-brief.md`; its result is `NNN-<role>-result.md`, not
  empty, both names in any letter case. A `-blocked.md` file is not a result. A
  file named otherwise is not judged.
- The seven sections are `##` headings in order, in any letter case; others may
  sit between them.
- An antagonist result needs the same table and verdict line as a round.

`C14`, the plan, only when there is a delegation record and `D1` finds an approved
plan:

- The deciding plan section has the columns `Agent`, `Task`, `Stipulated context`,
  `Chosen model`, `Recommended model` and `Justification`, and a `YYYY-MM-DD` date
  in its heading, its `**Date:**` line or its `**Decision:**` line.
- Order: the commit that added the first delegation record must hold an approved
  plan in `AUDIT.md`. When that commit added both, or no record is committed, the
  step says it cannot be judged. Who wrote the approval is never judged.

`D1` with the key: its `FAIL` lines become `WARN` while every delegation record is
below N. Without the key, `D1` is as ADR 0029 says.

## Consequences / trade-offs

- A ticket without the key is judged strictly from its first record, so an
  existing ticket can fail until it declares `checks_from`. `doctor` reports the
  same steps.
- The agent can write the key, the verdict and the approval; the check reads what
  is written.
- A delegation in progress has a briefing and no result yet: `C11` fails until the
  result is recorded.
- A delivery renamed between rounds counts as two: its rounds are not added up,
  and the old name keeps its unapproved last round.
- A delivery that ends in `ESCALATE_TO_HUMAN` holds the status back until a later
  round of it says `APPROVED`.
- `C14` sees only what git holds: a shallow clone or a commit that moved the
  records shows both together, and the order is then not judged.

## Validation criteria

`tests/ticket-check-records.test.ts`: each step passing and failing, the cut-off,
a ticket made by `ticket init` and the delivered templates filled in.

## Contracts and payloads

The key, in `docs/tickets/<id>/INDEX.md`:

```yaml
---
ticket: CLAUDE-KIT-001
mode: full
status: VERIFYING
checks_from: 123
---
```

Lines `maestro ticket check` printed on CLAUDE-KIT-001 while delegation 123 was in
progress:

```text
FAIL C11 1 briefing(s) without a result: 123-executor
WARN C11 12 briefing(s) without a result, below delegation 123: 008-executor, 012-executor, 015-executor, 016-executor, 017-executor and 7 more
OK C14 the plan has its columns and a date; whether it was approved before the first delegation record cannot be judged (commit 5a3bfd4 adds the record and the approval together); who wrote the approval cannot be judged
```
