# Ticket commands

[← Back to the docs](../README.md)

`maestro ticket` starts a ticket, keeps a small progress cache and prints the
Wayfinder block and the next-session prompt, so the agent calls a tool instead
of redoing the work by hand. The decision is
[ADR 0027](../adr/0027-maestro-ticket-and-progress-index.md) (PROPOSED).

| Command | What it does |
| --- | --- |
| `maestro ticket init --ticket <id> --mode full\|local` | In the worktree that `maestro task open` made: copies `docs/_template/` to `<docs-root>/<id>/` (without the ADR example), sets `ticket`, `mode`, `status: DRAFT` and `updated` in `INDEX.md`, creates `PROGRESS.yaml` and `NEXT-SESSION.md`. Never overwrites a ticket folder. |
| `maestro ticket init --ticket <id> --adopt` | For a ticket folder that predates the tool: reads the mode from `INDEX.md` and creates only what is missing, an empty `PROGRESS.yaml` and `NEXT-SESSION.md` (or appends an empty delimited block to a `NEXT-SESSION.md` without markers). Never overwrites, never edits `INDEX.md`, no git; with nothing missing it says so and exits 0. |
| `maestro ticket progress set --phase <n> --category <name> --status <s> [--ticket <id>]` | The only writer of `PROGRESS.yaml`; `<s>` is `pending`, `in-progress` or `done`. |
| `maestro ticket status [--ticket <id>]` | Read only. Prints the Wayfinder block and the next-session prompt; a datum it cannot read is `unknown (<file>: <why>)`, never inferred. |
| `maestro ticket check [--ticket <id>]` | Read only. Structure (`FAIL`), coherence with git (`WARN`) and drift against `LOGBOOK.md` (`WARN`, the LOGBOOK wins). Exit 1 only with a `FAIL`. |

Output and exit codes follow `maestro task`: `OK`, `WARN` or `FAIL` per step;
exit 0, 1 (a refusal or a `FAIL`) or 2 (a usage error).

Limits worth knowing:

- `--phase` is an integer from 0 to 999999 without leading zeros; `progress set` and the reader of `PROGRESS.yaml` share the bound.
- A ticket id is refused (exit 2) when it is empty, `.` or `..`, or contains `/` or `\`, even if `workflow.ticket.pattern` would allow it.
- `INDEX.md`, `LOGBOOK.md`, `PROGRESS.yaml` and `NEXT-SESSION.md` must be regular readable files (`check` T2); a directory in their place is a `FAIL`, and `status` prints `not a readable file`.
- A symlinked `PROGRESS.yaml` or `NEXT-SESSION.md` is never replaced: `progress set` (P2) and `init --adopt` (A4) refuse it and write nothing.
- A duplicate key or CRLF line endings in the front matter of `INDEX.md` is `FAIL T1` (`FAIL A2` in `--adopt`).
- `init --adopt` leaves a `NEXT-SESSION.md` whose markers are reversed or repeated untouched and prints `WARN A4`; `check` T4 fails until you fix it by hand. If a write fails after the first file was renamed, `FAIL A5` names the files already written; nothing is rolled back.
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
