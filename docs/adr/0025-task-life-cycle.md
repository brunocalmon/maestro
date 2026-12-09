---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-09
---

# ADR 0025 — The task life cycle is a deterministic command, open and close

## Status

PROPOSED on 2026-12-09. The human accepts it at the gate.
Answers FIND-INT-064.

## Context

The human's rule, translated: whoever implements (the maestro) owns the whole
cycle of a task, and states and checks each step. It is the dishes rule: wash
your dishes after eating.

- **Open.** Be on the default branch, check that it equals `origin`, check that
  `verify` is green on it, and only then create the branch and the worktree, and
  confirm.
- **Work.** Open a draft PR, `verify` green, PR ready for a peer.
- **Close.** The PR is merged, the default branch is updated with no conflict,
  `verify` is green on the updated default branch, and only then remove the
  worktree, the local branch and the stale registration, and confirm a single
  healthy default branch.
- **A defect on the updated default branch.** Find out whether it came from this
  branch or from elsewhere, open a documented issue and record the origin.
  Whether to fix it now or later is decided by priority. Cleanup continues only
  after the problem is recognised and recorded.

FIND-INT-064 records that this cycle was manual and was run in the wrong order.
Text in the skills and in the rules block tells the agent what to do; nothing
checks that each step happened, or in which order.

## Options evaluated

- **Instructions only** (skills and rules block) — pros: nothing to maintain /
  cons: this is what was already there, and it was run in the wrong order.
- **Closing of `ticket-verify` only** — pros: one place for the close / cons:
  opening has the same problem, and a skill is read by the agent, not run.
- **A hook** — pros: acts before the command runs / cons: a hook sees one call
  and can refuse it, but cannot run the sequence of checks and the cleanup, and
  it cannot tell the agent what the next step is.
- **A deterministic command** (chosen) — pros: the order is in code, each step
  prints `OK <id>` or `FAIL <id>`, the agent does not re-read or re-derive the
  steps (ADR 0026, principle c) / cons: one more command to keep, and the agent
  can still skip it.

## Decision

`maestro task open` runs steps A1 to A6 and `maestro task close` runs steps F1 to
F5, each step prints `OK <id>` or `FAIL <id>`, the command stops at the first
`FAIL`, and the maestro runs them and states each step, with the rules block and
the skills `ticket-init` and `ticket-verify` saying so.

## Consequences / trade-offs

What the commands do (`src/task/open.ts`, `src/task/close.ts`):

- `open --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]`:
  A1 on the default branch, A2 `git fetch origin` and the default branch equals
  `origin/<default>` (0 ahead, 0 behind), A3 working tree clean, A4 `verify`
  green on the default branch, A5 the branch and the path do not exist and
  `git worktree add <path> -b <branch> <default>` succeeds, A6 the worktree is on
  the branch, its HEAD equals the default branch and its tree is clean.
- `close --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]`:
  F1 the branch is an ancestor of `origin/<default>`, or `gh pr view` says
  `MERGED`; F2 the default branch is fast-forwarded to `origin/<default>`; F3
  `verify` is green on the updated default branch; F4 the worktree is clean with
  nothing unpushed and is removed, the branch is deleted with `git branch -d`
  (never `-D`) and registrations are pruned; F5 the branch and the path are gone,
  no prunable registration remains, the default branch equals `origin` and its
  tree is clean.
- A failed F3 prints that no cleanup was made and to find out whether the defect
  came from this branch or from elsewhere, open an issue (`gh issue create`) and
  record the origin and the priority. The command does not open the issue and
  does not decide the priority; the maestro does, and runs `close` again.
- Without `--verify`, `npm run verify` is used when `package.json` has that
  script; otherwise A4 and F3 fail.
- A worktree under `.claude/worktrees/`, or the primary repository itself, is
  refused in F4 and never removed.

Diagrams (the same ones are in
[the workflow docs](../workflow/task-life-cycle.md)).

Open:

```mermaid
flowchart TD
  A1["A1: on the default branch"] --> A2["A2: equal to origin"]
  A2 --> A3["A3: tree clean"]
  A3 --> A4["A4: verify green on the default branch"]
  A4 --> A5["A5: create worktree and branch"]
  A5 --> A6["A6: confirm"]
  A1 -- FAIL --> S["Stop: nothing created"]
  A2 -- FAIL --> S
  A3 -- FAIL --> S
  A4 -- FAIL --> S
  A5 -- FAIL --> S
  A6 -- FAIL --> S
```

Close:

```mermaid
flowchart TD
  F1["F1: merged"] --> F2["F2: default branch fast-forwarded"]
  F2 --> F3["F3: verify green on the updated default branch"]
  F3 --> F4["F4: remove worktree, branch, registration"]
  F4 --> F5["F5: single healthy default branch"]
  F1 -- FAIL --> S["Stop: nothing cleaned"]
  F2 -- FAIL --> S
  F3 -- FAIL --> D["Defect branch"]
  F4 -- FAIL --> S
  F5 -- FAIL --> S
```

Defect found on the updated default branch:

```mermaid
flowchart TD
  F3["F3 fails"] --> Q{"From this branch or from elsewhere?"}
  Q --> I["Open a documented issue and record the origin"]
  I --> P{"Priority: fix now or later"}
  P --> R["Recognised and recorded"]
  R --> C["Run close again: cleanup continues"]
```

Known limits, paid by this decision (from
`docs/CLAUDE-KIT-001/delegations/080-executor-result.md`):

- A squash-merged branch passes F1 through `gh` (`MERGED`) but `git branch -d`
  refuses it, so F4 fails; `-D` is never used.
- The unpushed check counts commits that are on no remote ref, so it can fail
  falsely when the remote branch was deleted after a squash merge.
- `--verify` runs through `sh -c`.
- The `gh` path is not tested: the test fixtures have no GitHub remote.
- The tool cannot force an agent to run it. A guard that refuses a task branch
  or a phase start without the check is a follow-up and is not built.

## Validation criteria

- `tests/task-open.test.ts`: A1 to A6, each failure stopping the run, in a real
  bare `origin` and clones.
- `tests/task-close.test.ts`: F1 to F5, each failure stopping the run, the
  cleanup, and what is never removed.

## Contracts and payloads

Output, one line per step, stopping at the first `FAIL`:

```text
OK A1 on the default branch main
FAIL A2 main is 1 behind origin/main; fast-forward with `git merge --ff-only origin/main` and run again
```

Exit code: 0 when every step is `OK`, 1 at the first `FAIL`, 2 for a usage
error (`src/task/command.ts`).
