---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-12
---

# ADR 0030 — `ticket check` judges the records, strictly from a delegation number on

## Status

ACCEPTED on 2026-12-12 by the human: the cut-off, option A of the
[discussion](../discussions/2026-12-12-record-checks-severity.md), which is the
origin. The details under "Settled while implementing" were not put to the human.
Extends [ADR 0029](0029-ticket-check-judges-plan-and-model.md) for a ticket with
the `checks_from` key. Addresses FIND-INT-091: checks 6 and 11 to 14 first, then
checks 1 to 5 and 7 to 10 (the extension below, not put to the human; see
[FINDINGS.md](../tickets/CLAUDE-KIT-001/FINDINGS.md)).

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
- A delivery starts at a `Round 1`. The number of a round is the higher of its
  heading and the count of distinct antagonist delegations of `delegations/` that
  the headings of the delivery cite. Above 3, an earlier round of the delivery
  must say `ESCALATE_TO_HUMAN`.
- `status` `APPROVED`, `IMPLEMENTING`, `VERIFYING` or `DONE` needs a round whose
  verdict is `APPROVED`, unless `workflow.antagonist.mandatory` is `false`. With
  `checks_from`, at least one round and only old rounds, its absence is a `WARN`.

`C11` to `C13`, the records of `delegations/`:

- A briefing is `NNN-<role>-brief.md`; its result is `NNN-<role>-result.md`. A
  `-blocked.md` file is not a result.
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

## Extension: checks of the wiki and the repository

Steps `C1` to `C5` and `C7` to `C10`, numbered as in FIND-INT-091. All judge the
present state and ignore `checks_from`, except `C5`: a finding carries no
delegation number, so with a valid key its `FAIL` is a `WARN`, and without it a
`FAIL`. Settled while implementing:

- `C1`: the pages are the files of the installed template folder
  `<docs.root>/tickets/_template/`, without the example decision, plus
  `adr/000-index.md`, `PROGRESS.yaml` and `NEXT-SESSION.md`. Without that folder
  the step is a `WARN` (not checked). The template `INDEX.md` now lists
  `NEXT-SESSION.md`.
- `C2`: the seven states, in that letter case. Whether the status is coherent
  with the records stays with `C6`; transitions are not judged.
- `C3`: inline links, images and reference definitions outside fences, comments
  and code spans; URLs and bare anchors are skipped; `#` and `?` parts are cut; a
  leading `/` is the repository root.
- `C4`: rows of the tables with a `Status` column. A row links a file directly in
  the ADR folder. The ADRs of the ticket are those whose front matter has
  `ticket: <id>`; rows for other ADRs are allowed. The status of the row is not
  compared with the status inside the ADR.
- `C5`: a finding is a `###` section of `FINDINGS.md`. The fields are a
  `| Label | value |` row or a `**Label:** value` line, with the labels of the
  template. Summary rows, other prose and the value of the type are not judged.
- `C7`: the file of `HEAD` must be a prefix of the working file, line by line,
  CRLF read as LF. A line inserted before the end fails too.
- `C8`: tracked and untracked files that git does not ignore. Each pattern is a
  regular expression matched line by line; one place per file and pattern is
  listed.
- `C9`: the globs are the texts between backticks under a `## Scope` heading of
  `OVERVIEW.md`: `**/` any folders, `**` anything, `*` and `?` within a name,
  `{a,b}`, a trailing `/` all below. Changed files are those that differ from the
  merge base with the default branch, plus untracked ones; the ticket folder is
  always in scope.
- `C10`: every `.md` file below the ticket folder but `INDEX.md`. A link to
  `delegations/` or to `delegations/000-README.md` covers the records there, which
  grow with every delegation. Other files and hidden ones are not pages.

## Consequences / trade-offs

- A ticket made before these steps, or adopted, can fail `C1` and `C10` until the
  missing pages are copied and listed.
- A repository that tests the test lint itself must not write a forbidden pattern
  literally in a file the lint reads; this one builds it from two parts.
- A `LOGBOOK.md` change that is already committed is not seen by `C7`.
- A ticket without the key is judged strictly from its first record, so an
  existing ticket can fail until it declares `checks_from`. `doctor` reports the
  same steps.
- The agent can write the key, the verdict and the approval; the check reads what
  is written.
- A delegation in progress has a briefing and no result yet: `C11` fails until the
  result is recorded.
- A delivery restarted as `Round 1` restarts the count of rounds.
- `C14` sees only what git holds: a shallow clone or a commit that moved the
  records shows both together, and the order is then not judged.

## Validation criteria

`tests/ticket-check-records.test.ts`: each step passing and failing, the cut-off,
a ticket made by `ticket init` and the delivered templates filled in.
`tests/ticket-check-wiki.test.ts`: `C1` to `C5` and `C7` to `C10`, passing and
failing.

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
