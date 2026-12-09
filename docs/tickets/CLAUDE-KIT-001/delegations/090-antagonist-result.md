# Result 090 — antagonist (sonnet), check of the round 3 fixes

Report as returned, shortened. Clone at `7d42f75`, build ok. Nothing changed in the repository.

R3-1 FIXED (an ignored `.env`: `FAIL F1b ... nothing was removed`, files intact). R3-2 FIXED. R3-3 FIXED (different roots). R3-4 FIXED, but see N1. R3-5 FIXED. R3-6 FIXED. **R3-7 NOT FIXED**: branches `Feat_X` and `feat-x` plus a `tmp new --label feat-x` directory; `close --branch feat/x` (label `feat-x`) removed the `feat-x-*` directory of the others; a branch named `tmp` would take the default-label directories. R3-8 FIXED (stand-in `gh` MERGED, not an ancestor: F1b refuses, no F2 or F3, main unchanged; the fast-forward-would-move case not shown). R3-9 not probed.

New defects:
- N1 FAIL (deadlock): with two stale registrations, the refusal tells the human to run `git worktree prune`, which drops this task's registration too; the next `close` fails with "no such worktree registered", F4 and F6 never run, the human must run `git branch -d` and clear the temporary files by hand. The same happens to anyone who runs `git worktree remove` or `prune` before `close`.
- N2 WARN (usability): any worktree with an ignored `node_modules/` (the normal case here) is refused; the message names no command; `close` is not usable as a one-step command.
- N3 WARN (docs): ADR 0025 and the workflow doc say F6 never removes another task's directories; the code removes any directory carrying the label. "Known limits" hides N1.
- N4 WARN (minor): the marker holds the realpath of the git common dir; if the repository is moved the old root is orphaned.

VERDICT: CHANGES_REQUIRED
