---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# ADR 0031 — `ticket check` judges the wiki of the ticket and the repository

## Status

ACCEPTED on 2026-12-13 by the human, who was given the main rules (which steps
fail, which warn, and the effect on older tickets). The origin is the
[discussion](../discussions/2026-12-12-record-checks-severity.md), where the
maestro proposed with option A how checks 4 and 9 would read; the human approved
the cut-off, not the details below. Split from
[ADR 0030](0030-ticket-check-judges-records-with-a-cut-off.md), which keeps the
cut-off and the record checks. Addresses checks 1 to 5 and 7 to 10 of
FIND-INT-091 (see [FINDINGS.md](../tickets/CLAUDE-KIT-001/FINDINGS.md)).

## Context

Global acceptance criterion 9 of
[REQUIREMENTS.md](../tickets/CLAUDE-KIT-001/REQUIREMENTS.md) asks for the 14
checks of the task prompt. None looked at the pages of the ticket folder, the ADR
index, the findings, the history of `LOGBOOK.md`, the test files or the files the
branch changed.

## Options evaluated

- **Deterministic steps of `ticket check`, on the present state** — pros: one
  command, the same result in `doctor` / cons: each step reads a format, so a
  record written otherwise is not seen or is judged wrongly.
- **Leave these checks to the Antagonist** — pros: no format to keep / cons:
  criterion 9 asks for the command, and the review costs a session each time.

## Decision

`ticket check` gets the steps `C1` to `C5` and `C7` to `C10`, numbered as in
FIND-INT-091. All judge the present state and ignore `checks_from`, except `C5`: a
finding carries no delegation number, so with a valid key its `FAIL` is a `WARN`,
and without it a `FAIL`.

Settled while implementing:

- `C1`: the pages are the files of the installed template folder
  `<docs.root>/tickets/_template/`, without the example decision, plus
  `adr/000-index.md`, `PROGRESS.yaml` and `NEXT-SESSION.md`. Without that folder
  the step is a `WARN` (not checked). The template `INDEX.md` lists
  `NEXT-SESSION.md`; `ticket init` adds the link to the new ticket when an
  installed template from before does not have it, and no template is rewritten.
- `C2`: the seven states, in that letter case. Whether the status is coherent
  with the records stays with `C6`; transitions are not judged.
- `C3`: inline links, images and reference definitions outside code blocks
  (fenced or indented), comments and code spans of one or more lines; URLs and
  bare anchors are skipped; `#` and `?` parts are cut; a leading `/` is the
  repository root.
- `C4`: rows of the tables with a `Status` column. A row links a file directly in
  the ADR folder. The ADRs of the ticket are those whose front matter has
  `ticket: <id>` and, on the ticket's branch, those the branch added (committed or
  not, a rename aside) whose front matter names no ticket, since the ADR template
  has no front matter. Rows for other ADRs are allowed. The status of the row is
  not compared with the status inside the ADR.
- `C5`: a finding is a `###` section of `FINDINGS.md`, or a `##` section titled
  `F-<NN>`, whose other `###` headings are its parts. The fields are a
  `| Label | value |` row or a `**Label:** value` line, with the labels of the
  template. Summary rows, other prose and the value of the type are not judged.
- `C7`: the file of `HEAD` must be a prefix of the working file, line by line,
  CRLF read as LF. A line inserted before the end fails too.
- `C8`: tracked and untracked files that git does not ignore. Each pattern is a
  regular expression matched line by line; one place per file and pattern is
  listed. The default pattern matches its word only as a whole token, not inside a
  longer name; a configured pattern means what it says.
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
- A `config.yaml` that already holds the earlier default keeps it, and it still
  matches inside a longer name until the person changes it.
- An ADR without `ticket:` is not asked for from another branch, such as after the
  merge. When the default branch cannot be compared, `C4` warns that it could not
  look for it.
- A `LOGBOOK.md` change that is already committed is not seen by `C7`.

## Validation criteria

`tests/ticket-check-wiki.test.ts`: `C1` to `C5` and `C7` to `C10`, passing and
failing.

## Contracts and payloads

The configuration `C8` reads, in `.maestro/config.yaml`, with its default pattern
in the form the file takes it:

```yaml
workflow:
  test_lint:
    forbidden_patterns: ['(?<![\w-])id-test(?![\w-])']
```

Lines `maestro ticket check` prints:

```text
FAIL C4 ADR index: docs/adr/0001-made.md has no row
FAIL C10 pages INDEX.md does not link: NEXT-SESSION.md
```
