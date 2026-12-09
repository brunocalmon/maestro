## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first: write each failing test, run it and see it fail for the right reason, then fix, then see it pass. Never change a test's setup after its red run without saying so in the report.

## Task

Fix the nine defects R3-1 to R3-9 recorded in `docs/tickets/CLAUDE-KIT-001/delegations/088-antagonist-result.md` (read it first, it has file and line). Decisions already taken by the human:

- R3-1: the preflight refuses a worktree that holds ignored files (use `git status --porcelain --ignored`), prints the first files it found, and says "nothing was removed". Never `--force`.
- R3-7: `task close` step F6 removes only the temporary directories of its own task: those created with the label of the branch (decide a simple, deterministic label from the branch name, for example the branch with `/` replaced by `-`; `tmp new` with `--label` already prefixes the directory). `tmp clean` with no `--path` stays the explicit way to clear the whole project root. State this in ADR 0025 and in `docs/workflow/task-life-cycle.md`.
- R3-8: decide the squash-merge case (merged per `gh` but not an ancestor) in the preflight, before F2 moves the default branch. It stays a refusal (Q58: keep refusing), but now nothing has moved.
- R3-4: prune only the registration of the worktree being closed, not globally (for example `git worktree remove` on a missing directory via the stale entry, or `git worktree prune` only when `git worktree list --porcelain` shows only that entry as prunable; pick the safest and justify it in the report).
- R3-3: derive the project root hash from something unique per repository (the realpath of the common git dir), so two bare repositories in one parent get two roots.
- R3-2: `tmp clean --path` treats a symlink as a link: remove the link only, never its target.
- R3-5: refuse a temporary root or its parent whose mode allows group or other access (`mode & 0o077`), and say how to fix it in the message.
- R3-6: resolve `TMPDIR` to an absolute real path; refuse a relative `TMPDIR` with a clear message; create nothing inside the repository.
- R3-9: print the step ids in order (rename the preflight id, for example `F1b`, and update docs, diagrams and tests that cite it); the F3-failure test must assert F6 did not run and the temporary directory survives; add tests for root mode, relative and symlink `TMPDIR`, marker as directory or symlink, `--path` symlink to a sibling, ignored files, the bare-repository collision; put a map D1 to D7 (and R3-1 to R3-9) to the test names in `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md` under "Task life cycle", reading the D1 to D7 list in `delegations/085-antagonist-result.md`.

## Constraints

Real git repositories and real directories in tests, no mocks (the stand-in `gh` executable is accepted), a fresh temporary directory per test. No `--force`, `-D` or `rm -rf` in the code. Keep the changes small and direct (SOLID, DRY, YAGNI, KISS). Do not touch `guard-destructive`. Bump the version with `npm version patch --no-git-tag-version`. Do not commit, push or open anything: the maestro commits. No Co-Authored-By trailer anywhere.

- Temporary files (clones, logs, probes): only in the directory printed by `maestro task tmp new [--label <name>]` (its last line; run `node dist/cli.js task tmp new --label 089` after `npm run build`); never `mktemp -d`. The maestro runs `maestro task tmp clean` after the result is recorded.
- Tests may delete their own fixtures with `fs.rm` in teardown; the hook stops `rm -rf` in a shell, do not work around it, report it.

## Verification

`npm run verify` exit 0 at the end (the count of tests will grow), and `git status` shows only the intended files.

## Expected output

At most 40 lines: per defect, what changed and which test proves it (name, red then green); the choice made for R3-4 and the F6 label with the reason; what you could not fix or are unsure about; the final `npm run verify` result and the files changed.
