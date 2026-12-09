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
| `maestro task close --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main] [--allow-ignored <path>]...` | F1, F1b, F2 to F6 | the same |
| `maestro task tmp new [--label <name> \| --branch <name>]` | one step | `OK tmp created`, then the absolute path of the new directory as the last line |
| `maestro task tmp clean [--path <dir>]` | one step | `removed <n> entries` and `OK single clean`, or `OK nothing to clean`, or `FAIL tmp ...` |

Both run in the primary repository. Without `--verify`, `npm run verify` is used
when `package.json` has that script. Every `git` and `gh` call, and the verify
command, runs without `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR`,
`GIT_INDEX_FILE` and `GIT_PREFIX`.

## Open

```mermaid
flowchart TD
  A0["A0: branch name valid (not @, not refs/...), path outside the primary repository"] --> A1["A1: on the default branch"]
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
  A5 -- FAIL --> S5["Stop: nothing remains; a branch that git created is removed again"]
  A6 -- FAIL --> L["Stop: worktree and branch REMAIN; the message gives the commands to remove them"]
```

A5 treats a dangling symlink at the path as existing. If `git worktree add -b`
fails, `open` removes the branch it just created (`git branch -d`; it is empty and
equal to the default branch), so a retry works; if that removal fails, the message
says what remains and the command. A failure at A6 does not remove what A5
created: the message says what exists and prints `git worktree remove <path>` then
`git branch -d <name>`.

## Close

```mermaid
flowchart TD
  F1["F1: branch merged into origin/default (git, or gh says MERGED); worktree is on the branch"] --> P["F1b preflight: every check that does not depend on the fast-forward"]
  P --> F2["F2: default branch fast-forwarded to origin"]
  P -- "worktree directory and registration already gone, branch merged" --> F4
  F2 --> F3["F3: verify green on the updated default branch"]
  F3 --> F4["F4: remove worktree, delete branch (never forced)"]
  F4 --> F5["F5: confirm a single healthy default branch"]
  F5 --> F6["F6: remove the temporary directories carrying the label of the branch (fs.rm, only inside the marked root)"]
  F6 --> D["Task closed"]
  F1 -- FAIL --> S["Stop: nothing was removed"]
  P -- "refusal: dirty, unpushed, ignored path not named, other stale registration" --> S
  F2 -- FAIL --> S2["Stop: nothing was removed; the default branch is as F2 left it"]
  F3 -- FAIL --> DEF["Defect branch (next diagram)"]
  F4 -- FAIL after the worktree was removed --> H["Stop: partly removed; the message says what"]
  F5 -- FAIL --> K["Stop: the cleanup was made, the confirmation failed"]
  F6 -- FAIL --> T["Prints what remains; nothing is undone"]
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

## What the F1b preflight checks

Right after F1, before F2 and F3 touch the default branch, all of: the worktree
is not the primary repository nor a parent of it, and (symlinks resolved) is not
under `<primary>/.claude/worktrees/`; if the path does not exist, `git worktree
list --porcelain` has a prunable registration for exactly that path and that
branch, and no other prunable registration (otherwise "other stale
registration(s)", with their exact paths, and nothing is pruned); if the path
does not exist and has no registration either (a manual `git worktree remove` or
`prune` already ran), the branch must not be checked out anywhere else, and the
close goes on to delete only the branch (N1); a path registered for another
branch, or a branch checked out elsewhere, is "no such worktree registered".
The worktree is on `--branch`, clean, and every ignored top-level path (`git
status --porcelain --ignored`; `git worktree remove` would delete it) is named
with `--allow-ignored <path>` (repeatable; `node_modules` and `node_modules/`
both work); otherwise the refusal lists them and prints the ready command, for
example `maestro task close ... --allow-ignored node_modules`. There is no
`--force` and no built-in list: a `.env` stays protected until you name it. It
also needs nothing unpushed (a git failure
is reported with git's error); the primary repository is clean; `--branch` is an
ancestor of `origin/<default>`, so that after F2 `git branch -d` will succeed (a
squash merge accepted by `gh` is refused here, before anything moved). A refusal
here leaves the default branch untouched and says "nothing was removed". Only
after F2 and F3 does it run `git worktree remove` and `git branch -d`; it prunes
only when the worktree directory was already gone and its registration is still
there, and then only because the preflight proved that registration is the only
prunable one; with the registration already gone it does not prune at all.

## F6 and the temporary directories

`maestro task tmp new --label <name>` creates `<root>/<name>-<8 hex>`;
`--branch <name>` computes the label of a task: the branch lowercased with every
character outside `[a-z0-9-]` turned into `-`, then `-` and 6 hex of the sha1 of
the exact branch name (`feat/x` is `feat-x-<6 hex>`), so `Feat_X`, `feat-x` and
`feat/x` get three labels. Agents use `--branch`, never a label built by hand.
F6 removes only the directories that match `<that label>-<8 hex>` in the project
root: not another branch's, not a plain `--label feat-x` one, not the default
`tmp-<8 hex>` ones. `maestro task tmp
clean` with no `--path` stays the explicit way to clear the whole root. The root
is `<TMPDIR or /tmp, symlinks resolved>/maestro-<uid>/<8 hex of sha1 of the real
git common dir>`; a relative `TMPDIR` is refused, a root or parent open to group
or others (`mode & 0o077`) is refused with the `chmod 700` to run, and `--path`
that is a symlink removes the link, never its target.

## Known limits

- A squash merge accepted by `gh` fails the preflight ("nothing was removed",
  with the reason): the branch is not an ancestor of `origin/<default>`. Remove
  the worktree and the branch by hand once the work is confirmed to be in.
- A second `close` after a success exits 1 at F1: the branch no longer exists.
- There is no automatic rollback of `open` after A5; see the A6 note above. Only
  a failed `git worktree add` removes the branch it created.
- If `git branch -d` fails after the worktree was removed, the cleanup is half
  done and the message says what was removed.
- The unpushed check counts commits that are on no remote ref, so it can fail
  falsely when the remote branch was deleted after a squash merge.
- The real `gh` is not tested: the test fixtures have no GitHub remote; a
  stand-in `gh` answering `MERGED` covers the branch that trusts it.
- `git worktree prune` is global: `close` runs it only when the worktree
  directory is already gone, its registration is still there and the preflight
  found it to be the only prunable one; with another stale registration it
  refuses, naming them, and tells you to prune only if they are dead (a prune
  or a `git worktree remove` before `close` is fine: the close then deletes only
  the branch, and F5 looks only at this task's registration). After a normal
  close another stale registration stays.
- The ignored-path check compares the top-level paths exactly as git prints them
  (trailing `/` ignored); a name that git quotes (spaces, unusual characters) is
  compared quoted.
- The temporary root is named after the realpath of the git common dir: if the
  repository is moved, the old root is orphaned (harmless, under the temporary
  directory, cleared when it is) and a new one is created.
- A plain `--label` directory is never removed by `close`; clear it with
  `tmp clean --path`.
- `--verify` runs through `sh -c`.
- The tool cannot force an agent to run it.
