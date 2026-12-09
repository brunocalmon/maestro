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
F6, each step prints `OK <id>` or `FAIL <id>`, the command stops at the first
`FAIL`, and the maestro runs them and states each step, with the rules block and
the skills `ticket-init` and `ticket-verify` saying so.

## Consequences / trade-offs

What the commands do (`src/task/open.ts`, `src/task/close.ts`):

- `open --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]`:
  A0 the branch name is valid (`git check-ref-format --branch`, and not `@` nor
  starting with `refs/`) and the path is not the primary repository, a parent of
  it, or inside it (after `realpath` of the existing ancestor, whatever the
  depth), checked before the long `verify`;
  A1 on the default branch, A2 `git fetch origin` and the default branch equals
  `origin/<default>` (0 ahead, 0 behind), A3 working tree clean, A4 `verify`
  green on the default branch, A5 the branch and the path do not exist (a dangling symlink counts as
  existing) and `git worktree add <path> -b <branch> <default>` succeeds; if it
  fails after creating the branch, the branch is removed again (`git branch -d`)
  and the message says so, or says what remains and the command, A6 the worktree is on
  the branch, its HEAD equals the default branch and its tree is clean.
- `close --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]`:
  F1 the branch exists, the worktree (if it exists) has that branch checked out,
  and the branch is an ancestor of `origin/<default>` or `gh pr view` says
  `MERGED`; F2 the default branch is fast-forwarded to `origin/<default>`; F3
  `verify` is green on the updated default branch; F4 is a preflight and then the
  removal. The checks that do not depend on the merge run right after F1, before
  F2 and F3, so a refusal leaves the default branch untouched: the worktree is
  not the primary repository nor a parent of it, and (after resolving symlinks)
  not under `<primary>/.claude/worktrees/`; a worktree path that does not exist
  must have a prunable registration in `git worktree list --porcelain` for
  exactly that path and branch, else "no such worktree registered" and nothing
  is pruned; the worktree is on the branch, clean, with nothing unpushed (a git
  failure is reported with git's error); the primary repository is clean. After
  F2 and F3, the branch must be an ancestor of the local default branch, so
  `git branch -d` will succeed. Only when every check passes does it run
  `git worktree remove`, `git branch -d` and `git worktree prune` (global, but it
  only drops registrations whose directory is already missing). A refusal
  removes nothing and says so. F5 the branch and the path are
  gone, no prunable registration remains, the default branch equals `origin` and
  its tree is clean.
- A failed F3 prints that no cleanup was made and to find out whether the defect
  came from this branch or from elsewhere, open an issue (`gh issue create`) and
  record the origin and the priority. The command does not open the issue and
  does not decide the priority; the maestro does, and runs `close` again.
- Without `--verify`, `npm run verify` is used when `package.json` has that
  script; otherwise A4 and F3 fail.
- A worktree under `.claude/worktrees/` (compared by resolved path, so a
  symlink into it is refused), the primary repository itself, or a parent of it,
  is refused in F4 and never removed.
- Every `git` and `gh` call, and the verify command, runs without `GIT_DIR`,
  `GIT_WORK_TREE`, `GIT_COMMON_DIR`, `GIT_INDEX_FILE` and `GIT_PREFIX` in its
  environment.
- When `open` fails at A6 the worktree and the branch exist and stay: the
  message says so and prints `git worktree remove <path>` then
  `git branch -d <name>`. There is no automatic rollback after A5.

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
  V["A0: branch name and path valid"] -- FAIL --> S["Stop: nothing created"]
  V --> A1
  A1 -- FAIL --> S
  A2 -- FAIL --> S
  A3 -- FAIL --> S
  A4 -- FAIL --> S
  A5 -- FAIL --> S5["Stop: nothing remains; a branch git created is removed again"]
  A6 -- FAIL --> L["Stop: worktree and branch REMAIN; message gives the two commands to remove them"]
```

Close:

```mermaid
flowchart TD
  F1["F1: merged, worktree on the branch"] --> P["F4 preflight: checks that do not depend on the merge"]
  P --> F2["F2: default branch fast-forwarded"]
  F2 --> F3["F3: verify green on the updated default branch"]
  F3 --> F4["F4: ancestor check, remove worktree, branch, registration"]
  F4 --> F5["F5: single healthy default branch"]
  F5 --> F6["F6: temporary files of the project removed (tool-owned, fs.rm)"]
  F1 -- FAIL --> S["Stop: nothing removed"]
  P -- refusal --> S
  F2 -- FAIL --> S
  F3 -- FAIL --> D["Defect branch"]
  F4 -- refusal at the ancestor check --> S
  F4 -- FAIL after the worktree was removed --> H["Stop: partly removed; the message says what"]
  F5 -- FAIL --> K["Stop: cleanup was made, the check failed"]
  F6 -- FAIL --> T["Reports what remains; nothing is undone"]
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

- A squash-merged branch passes F1 through `gh` (`MERGED`) but is not an
  ancestor of the local default branch, so the F4 preflight refuses it with
  "nothing was removed" and says why; `-D` is never used, and the worktree and
  the branch are removed by hand after the human confirms the work is in.
- A second `close` after a success fails at F1 with exit 1: the branch no
  longer exists locally.
- There is no automatic rollback of `open` after A5: a failure at A6 leaves the
  worktree and branch, and the message gives the commands to remove them. Only a
  failed `git worktree add` removes the branch it created.
- `git worktree prune` is global, but it only drops registrations whose
  directory is already missing; `close` runs it only for a registration of the
  exact path and branch it was given.
- If `git worktree remove` succeeds and `git branch -d` then fails, the cleanup
  is half done; the preflight makes this unlikely and the message says what was
  removed.
- The unpushed check counts commits that are on no remote ref, so it can fail
  falsely when the remote branch was deleted after a squash merge.
- `--verify` runs through `sh -c`.
- The real `gh` is not tested: the test fixtures have no GitHub remote; a stand-in `gh` answering `MERGED` covers the branch that trusts it.
- F6 (FIND-INT-065) removes the project's temporary root, `<tmpdir>/maestro-<uid>/<8 hex of sha1 of the
  primary repository>`, through `maestro task tmp clean`'s code: Node `fs.rm`, only after the root is
  proven to be a real directory of the current user with this repository's marker, a symlink removed as
  a link and never followed. It runs after F5 so a cleanup problem never blocks the branch and worktree
  cleanup; an F6 failure undoes nothing and prints what remains. Trade-offs: the agent still cannot be
  forced to create its temporary files there or to call `maestro task tmp clean`; `guard-destructive` is
  untouched (no exception for `rm -rf`), the tool owns the deletion instead.
- The tool cannot force an agent to run it. A guard that refuses a task branch
  or a phase start without the check is a follow-up and is not built.

## Validation criteria

- `tests/task-open.test.ts`: A0 to A6, each failure stopping the run, in a real
  bare `origin` and clones; invalid branch names, the A6 leftover message and an
  inherited `GIT_DIR` (P7); D1 (dangling symlink, failed `worktree add` removes
  its branch), D2 (path inside the primary), D4 (verify without the location
  variables), D5 (`@`, `refs/`).
- `tests/task-tmp.test.ts`: `tmp new` and `tmp clean` (label, `--path` inside and outside, symlinks, root
  that is a symlink, no marker, another repository's marker, missing root, not a git repository);
  `tests/task-close.test.ts` also covers F6.
- `tests/task-close.test.ts`: F1 to F6, each failure stopping the run, the
  preflight removing nothing (P1 another branch, P5 symlink into
  `.claude/worktrees/`, P7, dirty primary, primary and parent-of-primary,
  unpushed, squash), the cleanup, and each F5 failure through
  `confirmSingleHealthy`; D3 (typo path, other branch, real prunable case), D4
  (verify and `gh` without the location variables), D6 (a refusal leaves the
  default branch untouched).
- The `gh` path is exercised with a `gh` executable on `PATH` that answers
  `MERGED` (the only stand-in; `git` is always real).

## Contracts and payloads

Output, one line per step, stopping at the first `FAIL`:

```text
OK A1 on the default branch main
FAIL A2 main is 1 behind origin/main; fast-forward with `git merge --ff-only origin/main` and run again
```

Exit code: 0 when every step is `OK`, 1 at the first `FAIL`, 2 for a usage
error (`src/task/command.ts`).
