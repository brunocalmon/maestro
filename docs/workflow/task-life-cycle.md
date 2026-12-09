# Task life cycle

[← Back to the docs](../README.md)

Whoever implements owns the whole cycle of a task: opens it from a healthy
default branch, works it through a pull request, and closes it back to a healthy
default branch. The Maestro states each step and its result, and runs the two
deterministic commands below. The decision is
[ADR 0025](../adr/0025-task-life-cycle.md).

| Command | Steps | Output |
| --- | --- | --- |
| `maestro task open --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]` | A1 to A6 | `OK <id>` or `FAIL <id>` per step, stopping at the first `FAIL` |
| `maestro task close --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]` | F1 to F5 | the same |

Both run in the primary repository. Without `--verify`, `npm run verify` is used
when `package.json` has that script.

## Open

```mermaid
flowchart TD
  A1["A1: on the default branch"] --> A2["A2: equal to origin (0 ahead, 0 behind)"]
  A2 --> A3["A3: working tree clean"]
  A3 --> A4["A4: verify green on the default branch"]
  A4 --> A5["A5: create worktree and branch"]
  A5 --> A6["A6: confirm worktree on the branch, HEAD equals default, tree clean"]
  A6 --> W["Task open: work, draft PR, verify, PR ready for a peer"]
  A1 -- FAIL --> S["Stop: nothing was created"]
  A2 -- FAIL --> S
  A3 -- FAIL --> S
  A4 -- FAIL --> S
  A5 -- FAIL --> S
  A6 -- FAIL --> S
```

## Close

```mermaid
flowchart TD
  F1["F1: branch merged into origin/default (git, or gh says MERGED)"] --> F2["F2: default branch fast-forwarded to origin"]
  F2 --> F3["F3: verify green on the updated default branch"]
  F3 --> F4["F4: remove worktree, delete branch (never forced), prune registrations"]
  F4 --> F5["F5: confirm a single healthy default branch"]
  F5 --> D["Task closed"]
  F1 -- FAIL --> S["Stop: nothing was cleaned"]
  F2 -- FAIL --> S
  F3 -- FAIL --> DEF["Defect branch (next diagram)"]
  F4 -- FAIL --> S
  F5 -- FAIL --> S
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
