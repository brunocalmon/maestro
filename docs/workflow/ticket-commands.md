# Ticket commands

[← Back to the docs](../README.md)

`maestro ticket` starts a ticket, keeps a small progress cache and prints the
Wayfinder block and the next-session prompt, so the agent calls a tool instead
of redoing the work by hand. The decision is
[ADR 0027](../adr/0027-maestro-ticket-and-progress-index.md).

| Command | What it does |
| --- | --- |
| `maestro docs init` | Creates what is missing of the docs layout of ADR 0028 under `<docs-root>`: the ten kinds, each with a 3-line `README.md`, `tickets/_template/` and `README.md` as the index. Never overwrites; called by `maestro setup`. In the old layout (`<docs-root>/<id>/`) it refuses and says to run `maestro docs migrate --dry-run` first; `maestro setup` then skips the docs step with a `WARN`. No command reads a ticket in the old layout. |
| `maestro docs new <kind> <slug> [--ticket <id>]` | Creates one record of the wiki (ADR 0028): `brainstorm`, `discussion`, `rfc`, `prd` or `issue`, in `<docs-root>/<kind>s/`, with a front matter (`author`, `participants`, `date`, `ticket`, `status: open`, `origin`) and the sections of the folder's README; brainstorm and discussion names start with the date. `author` is the alias of `.maestro/state/user.yaml` (ADR 0028 gives the fallback). Never overwrites. |
| `maestro docs status` | Read only. One line per kind of the layout with its number of documents; empty kinds are marked. |
| `maestro ticket init --ticket <id> --mode full\|local` | In the worktree that `maestro task open` made: copies `<docs-root>/tickets/_template/` to `<docs-root>/tickets/<id>/` (without the ADR example), sets `ticket`, `mode`, `status: DRAFT` and `updated` in `INDEX.md`, creates `PROGRESS.yaml` and `NEXT-SESSION.md`, and links `NEXT-SESSION.md` in the new `INDEX.md` when the installed template (delivered before 2.1.116) does not. Never overwrites a ticket folder. |
| `maestro ticket init --ticket <id> --adopt` | For a ticket folder that predates the tool: reads the mode from `INDEX.md` and creates only what is missing, an empty `PROGRESS.yaml` and `NEXT-SESSION.md` (or appends an empty delimited block to a `NEXT-SESSION.md` without markers). Never overwrites, never edits `INDEX.md`, no git; with nothing missing it says so and exits 0. |
| `maestro ticket progress set --phase <n> --category <name> --status <s> [--ticket <id>]` | The only writer of `PROGRESS.yaml`; `<s>` is `pending`, `in-progress` or `done`. |
| `maestro ticket status [--ticket <id>]` | Read only. Prints the Wayfinder block and the next-session prompt; a datum it cannot read is `unknown (<file>: <why>)`, never inferred. |
| `maestro ticket check [--ticket <id>]` | Read only. Structure (`FAIL`), coherence with git (`WARN`) and drift against `LOGBOOK.md` (`WARN`, the LOGBOOK wins). Step `S1`: a drift of the docs layout is a `WARN`; the old layout is a `FAIL` (every path is wrong until `maestro docs migrate` runs). Step `D1`: the orchestration plan and the agents' models (`FAIL`, see below). Steps `C1` to `C5` and `C7` to `C10`: the wiki and the repository (see below). Steps `C6` and `C11` to `C14`: verdict rounds, briefings, results and the form of the plan (`FAIL`, see below). Exit 1 only with a `FAIL`. The record checks, `D1` and the `C` steps are below. |

`ticket check` also checks what was recorded. Each finding of these steps is a
`WARN`, never a `FAIL`:

| Step | `WARN` when | What to do |
| --- | --- | --- |
| `L2` | the last dated entry of `LOGBOOK.md` has no valid `Records:` line: neither `none: <reason>` nor only existing files | append to that entry a new line, `- Records: <path>, <path>` or `- Records: none: <reason>` |
| `L3` | a path listed in the `Records:` of the last dated entry is not an existing file | create or restore the file, or append to the entry a new `Records:` line with the correct path |
| `K1` | an ADR of this ticket cites no existing file of `rfcs/` or `discussions/` (from `workflow.docs.adr_origin_from` on), or that key is invalid | link its origin, or fix the key |
| `K2` | an RFC of this ticket with `status: accepted` is cited by no ADR | write the ADR with a link to it, or change the status |
| `K3` | `INDEX.md` has `type: new-task` and links no existing file under `prds/` | `maestro docs new prd <slug>` and link it |

A `LOGBOOK.md` entry is a `## <YYYY-MM-DD> ...` section; its `Records:` line
starts with `- Records:`, and lines in fences or comments are not read. The
logbook is append-only, so when an entry has more than one such line, the last
one is the one judged. Paths are relative to the repository, without spaces,
backticks optional; `path#anchor` checks the file, and a Markdown link stands for
its target, read from the repository root (a leading `/` allowed there; `../` is
refused). A folder, a missing file or a word such as `nothing` or `pending` makes
the line invalid. A `##` heading that is not dated ends the entry. `type:` is `new-task` or `other`;
absent means no PRD check.

An ADR is one of the ticket's when `<docs.root>/tickets/<id>/adr/000-index.md`
links it or its front matter has `ticket:` with the id. An index link is written
from the index's folder or from the repository root (`/docs/...` or `docs/...`).
`K1` wants a link or path (relative to the ADR, the repository or the docs root;
`/docs/...` is from the repository root) to a file that exists in `rfcs/` or
`discussions/`. A URL does not count as origin, even one that points at such a
file. `K2` wants the RFC's `rfcs/<name>.md` in some ADR.
Neither reads inside HTML comments or code fences, and neither judges whether the
document cited is the right one.

`workflow.docs.adr_origin_from` in `.maestro/config.yaml` is optional: a positive
integer, the first ADR number that `K1` checks, for a project whose older ADRs
have no RFC or discussion. An ADR whose file name starts with a lower `NNNN-` is
ignored by `K1`; a file without that number is checked. Absent, every ADR is
checked. Any other value is reported by `check`, `setup` and `doctor`, and every
ADR is checked. `setup` never adds the key and keeps the one you wrote.

Step `D1` judges the orchestration plan
([ADR 0029](../adr/0029-ticket-check-judges-plan-and-model.md)):

| `D1` | When | What to do |
| --- | --- | --- |
| `FAIL` | the ticket has a delegation record (a file in `delegations/` other than `README.md`, `000-README.md` and `briefing.md`) and `AUDIT.md` has no approved plan, read as `guard-delegation-plan` reads it | present the plan and record the person's decision |
| `FAIL` | an agent of the project declares a model ranked above the factory default of its role and no approved plan section of `AUDIT.md` has a row with the role under `Agent` and the model under `Chosen model` | get the model approved in a plan, or lower it |
| `WARN` | a model name is outside the ranking, or the agents' models cannot be read | use a ranked name, or fix the config |

The rank is `haiku` < `sonnet` < `opus`, `fable`; `inherit` is never judged. A
model passed in one delegation call is not seen.

The `C` steps judge the records themselves
([ADR 0030](../adr/0030-ticket-check-judges-records-with-a-cut-off.md), which
holds the exact rules):

| Step | `FAIL` when | What to do |
| --- | --- | --- |
| `C6` | a `## Round <N>` section of `AUDIT.md` lacks the table of 9 criteria or a valid `VERDICT:` line, says `APPROVED` without 9 `PASS`, or passes 3 rounds of a delivery since its last approved round without an earlier `ESCALATE_TO_HUMAN` among them (a sound `APPROVED` round restarts the count and the escalation; an unsound one does not; the delivery is what `## Round <N> — <delivery>` names, up to a `:` or a `(`; numbers run on across the ticket); `status` is `APPROVED` or later and no round says `APPROVED`, or the last round of a delivery does not (not asked with `workflow.antagonist.mandatory: false`) | record the round in the form of the `AUDIT.md` template; get the verdict, or correct the status |
| `C11` | a `NNN-<role>-brief.md` has no `NNN-<role>-result.md`, or an empty one, a delegation in progress included | record the result |
| `C12` | a briefing lacks one of the seven sections, or has them out of order | follow `delegations/briefing.md` |
| `C13` | a `NNN-antagonist-result.md` lacks the table of 9 criteria or a valid `VERDICT:` line | record the verdict as returned |
| `C14` | the approved plan lacks a column or a date, or git shows the first delegation record committed before an approved plan | complete the plan; the order cannot be repaired |

The other `C` steps judge the wiki and the repository as they are now
([ADR 0031](../adr/0031-ticket-check-judges-the-wiki-and-the-repository.md), which holds the exact
rules):

| Step | Reports | Level |
| --- | --- | --- |
| `C1` | a page `ticket init` creates is missing: the files of the template folder but the example decision, `adr/000-index.md`, `PROGRESS.yaml`, `NEXT-SESSION.md` | `FAIL`; `WARN` when the template folder is missing |
| `C2` | the front matter of `INDEX.md` does not parse, or `status` is not `DRAFT`, `ANALYSIS`, `APPROVED`, `IMPLEMENTING`, `VERIFYING`, `DONE` or `BLOCKED` | `FAIL` |
| `C3` | a relative link, image or reference of `INDEX.md` does not resolve (anchors are not checked) | `FAIL` |
| `C4` | a row of a `Status` table of `adr/000-index.md` links no file of the ADR folder or its status is not `PROPOSED`, `ACCEPTED`, `SUPERSEDED` or `REJECTED`; an ADR of the ticket has no row: one with `ticket: <id>` or, on the ticket's branch, one the branch added whose front matter names no ticket | `FAIL`; `WARN` when the default branch cannot be compared |
| `C5` | a finding of `FINDINGS.md` (a `###` block, or a `##` block titled `F-<NN>`) lacks a filled type, evidence, new ticket or before/after the merge | `FAIL`; `WARN` with `checks_from` |
| `C7` | `LOGBOOK.md` no longer starts with every line of its version in `HEAD` | `FAIL` |
| `C8` | a regular expression of `workflow.test_lint.forbidden_patterns` matches a line of a file of `workflow.test_lint.paths` (tracked or untracked, not ignored) | `FAIL`; `WARN` when the config is invalid, and the defaults are used |
| `C9` | a file changed since the branch left the default branch, uncommitted ones included, matches no glob written between backticks under `## Scope` in `OVERVIEW.md` (the ticket folder always counts as in scope); or there is no such glob | `WARN` |
| `C10` | a `.md` file of the ticket folder is not linked by `INDEX.md` (a link to `delegations/` or its `000-README.md` covers that folder) | `FAIL` |

A ticket adopted with `--adopt`, or made before these steps, can fail `C1` and
`C10` until the missing pages are copied from the template and listed.

`checks_from: <N>` in the front matter of `INDEX.md` turns the `FAIL` of records
of delegations numbered below N into `WARN`, for `C6`, `C11` to `C14` and `D1`,
and every `FAIL` of `C5`, whose findings carry no number.
Any value that is not a positive integer is `WARN C0`, and everything is judged
strictly.

With `workflow.enabled`, on a ticket branch whose ticket folder exists,
`maestro doctor` runs these checks too: each `FAIL` step is a doctor `FAIL` (exit
1) and each `WARN` step a doctor `WARN`. It writes nothing.

The `stop-logbook` hook also blocks the end of a turn, once, when this branch's
work is recorded in `LOGBOOK.md` but its last entry has no valid `Records:` line,
judged as `L2` judges it.

Output and exit codes follow `maestro task`: `OK`, `WARN` or `FAIL` per step;
exit 0, 1 (a refusal or a `FAIL`) or 2 (a usage error).

Limits worth knowing:

- `--phase` is an integer from 0 to 999999 without leading zeros; `progress set` and the reader of `PROGRESS.yaml` share the bound.
- A ticket id is refused (exit 2) when it is empty, `.` or `..`, or contains `/` or `\`, even if `workflow.ticket.pattern` would allow it.
- `INDEX.md`, `LOGBOOK.md`, `PROGRESS.yaml` and `NEXT-SESSION.md` must be regular readable files (`check` T2); a directory in their place is a `FAIL`, and `status` prints `not a readable file`.
- A symlinked `PROGRESS.yaml` or `NEXT-SESSION.md` is never replaced: `progress set` (P2) and `init --adopt` (A4) refuse it and write nothing.
- A duplicate key or CRLF line endings in the front matter of `INDEX.md` is `FAIL T1` (`FAIL A2` in `--adopt`).
- `init --adopt` leaves a `NEXT-SESSION.md` whose markers are reversed or repeated untouched and prints `WARN A4`; `check` T4 fails until you fix it by hand. If a write fails after the first file was renamed, `FAIL A5` names the files already written; nothing is rolled back.
- A FIFO, device or other non-regular file in place of `INDEX.md`, `PROGRESS.yaml` or `NEXT-SESSION.md` is never opened, so no command hangs on it: each reports `not a readable file`.
- `progress set` takes the lock `PROGRESS.yaml.lock` next to `PROGRESS.yaml` for its read-modify-write and does not wait. When two run at once, the loser exits 1 with `FAIL P1 another maestro ticket progress set is writing ...; nothing was written; run it again`; run it again. A lock left by a killed process is cleared by the next call (its pid no longer exists, or the lock is empty and older than 10 seconds); one held by a live process is never removed.
- A front matter key named like an object member (`constructor`, `toString`) is an ordinary key; CRLF on any line of the front matter delimiters is reported as CRLF.
- `--help` and `-h` are help only where a flag would stand, not as the value of a flag.

## Flow

```mermaid
flowchart LR
  A["Agent: writes entries by hand"] --> LB["LOGBOOK.md: authoritative"]
  A -- "ticket progress set" --> PY["PROGRESS.yaml: cache"]
  A -- "writes the prompt block" --> NS["NEXT-SESSION.md: the prompt"]
  IX["INDEX.md: ticket, mode, status"] --> ST["ticket status"]
  PY --> ST
  NS --> ST
  GIT["git: branch, worktree, clean tree"] --> ST
  ST --> OUT["Wayfinder block and prompt: read only"]
  LB -- "dated entry mentions the phase" --> CK["ticket check"]
  PY --> CK
  GIT --> CK
  IX --> CK
  NS --> CK
  CK -- "WARN: the LOGBOOK wins" --> A
```

## What is deterministic and what is only instruction

- Deterministic: the copy and the front matter of `init`, the exact format and
  atomic write of `PROGRESS.yaml`, the shape of the `status` output, the
  `check` steps and the exit codes.
- Only instruction: that the agent runs `init` at the start, `progress set`
  when a phase changes state, writes the prompt between the markers of
  `NEXT-SESSION.md`, pastes the `status` output and runs `check` before a phase
  gate and before `gh pr ready`. The tool cannot force any of these; a skipped
  call leaves the cache or the prompt stale, and `status` prints it as it is.
  `check` notices only a phase `done` that the LOGBOOK never mentions, by a text
  match that can give a false `WARN` or `OK`.
- Unchanged: the grilling, the `.env` check, the `LOGBOOK.md` and the ADR
  statuses stay with the agent.

The skills that call these commands are `ticket-init` and `ticket-verify`; the
rules are in `resources/skills/delegate/workflow-rules.md`.
