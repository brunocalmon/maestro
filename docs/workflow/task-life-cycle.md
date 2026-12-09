# Task life cycle

[← Back to the docs](../README.md)

Whoever implements owns the whole cycle of a task: opens it from a healthy
default branch, works it through a pull request, and closes it back to a healthy
default branch. The Maestro states each step and its result, and runs the two
deterministic commands below. The decision is
[ADR 0025](../adr/0025-task-life-cycle.md).

| Command | Steps | Output |
| --- | --- | --- |
| `maestro task open --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]` | A0 to A6 | `OK <id>` or `FAIL <id>` per step, stopping at the first `FAIL` |
| `maestro task close --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]` | F1 to F5 | the same |

Both run in the primary repository. Without `--verify`, `npm run verify` is used
when `package.json` has that script. Every `git` call runs without `GIT_DIR`,
`GIT_WORK_TREE`, `GIT_COMMON_DIR`, `GIT_INDEX_FILE` and `GIT_PREFIX`.

## Open

```mermaid
flowchart TD
  A0["A0: branch name and path valid"] --> A1["A1: on the default branch"]
  A1 --> A2["A2: equal to origin (0 ahead, 0 behind)"]
  A2 --> A3["A3: working tree clean"]
  A3 --> A4["A4: verify green on the default branch"]
  A4 --> A5["A5: create worktree and branch"]
  A5 --> A6["A6: confirm worktree on the branch, HEAD equals default, tree clean"]
  A6 --> W["Task open: work, draft PR, verify, PR ready for a peer"]
  A0 -- FAIL --> S["Stop: nothing was created"]
  A1 -- FAIL --> S
  A2 -- FAIL --> S
  A3 -- FAIL --> S
  A4 -- FAIL --> S
  A5 -- FAIL --> S
  A6 -- FAIL --> L["Stop: worktree and branch REMAIN; the message gives the commands to remove them"]
```

A failure at A6 does not remove what A5 created: the message says what exists and
prints `git worktree remove <path>` then `git branch -d <name>`.

## Close

```mermaid
flowchart TD
  F1["F1: branch merged into origin/default (git, or gh says MERGED); worktree is on the branch"] --> F2["F2: default branch fast-forwarded to origin"]
  F2 --> F3["F3: verify green on the updated default branch"]
  F3 --> P["F4 preflight: every check, nothing removed yet"]
  P --> F4["F4: remove worktree, delete branch (never forced), prune registrations"]
  F4 --> F5["F5: confirm a single healthy default branch"]
  F5 --> D["Task closed"]
  F1 -- FAIL --> S["Stop: nothing was removed"]
  F2 -- FAIL --> S
  F3 -- FAIL --> DEF["Defect branch (next diagram)"]
  P -- refusal --> S
  F4 -- FAIL after the worktree was removed --> H["Stop: partly removed; the message says what"]
  F5 -- FAIL --> K["Stop: the cleanup was made, the confirmation failed"]
```

## Defect found on the updated default branch

```mermaid
flowchart TD
  F3["F3: verify fails on the updated default branch"] --> Q{"Did the defect come from this branch?"}
  Q -- yes --> R1["Record the origin: this branch"]
  Q -- no --> R2["Record the origin: elsewhere"]
  R1 --> I["Open a documented issue with origin and priority"]
  R2 --> I
  I --> P{"Priority decides"}
  P -- fix now --> X["Fix it, then run close again"]
  P -- later --> L["Leave it recorded, then run close again"]
  X --> C["Cleanup continues only after the problem is recognised and recorded"]
  L --> C
```

The tool stops at F3 and prints what to do; it does not open the issue or
decide the priority.

## What the F4 preflight checks

After F3 passes and before anything is removed, all of: the worktree is not the
primary repository nor a parent of it, and (symlinks resolved) is not under
`<primary>/.claude/worktrees/`; the worktree is on `--branch`, clean, with
nothing unpushed (a git failure is reported with git's error); the primary
repository is clean; `--branch` is an ancestor of the local default branch, so
`git branch -d` will succeed. Only then `git worktree remove`, `git branch -d`,
`git worktree prune`. A refusal says "nothing was removed".

## Known limits

- A squash merge accepted by `gh` fails the preflight ("nothing was removed",
  with the reason): the branch is not an ancestor of the default branch. Remove
  the worktree and the branch by hand once the work is confirmed to be in.
- A second `close` after a success exits 1 at F1: the branch no longer exists.
- There is no automatic rollback of `open`; see the A6 note above.
- If `git branch -d` fails after the worktree was removed, the cleanup is half
  done and the message says what was removed.
- `--verify` runs through `sh -c`.
- The tool cannot force an agent to run it.
