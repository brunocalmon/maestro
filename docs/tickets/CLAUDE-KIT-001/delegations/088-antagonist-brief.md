## Role

Antagonist. Read-only, adversarial and pessimistic: look for what is wrong, missing or unproven. You have no earlier context. Work from the repository at `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`, only through a clone (see Verification).

## Task

Round 3. Judge the code that removes things: `src/task/close.ts` (steps F1 to F6, the preflight), `src/task/tmp.ts` (`tmp new`, `tmp clean`, the temporary root, the marker, the owner, the symlink handling), `src/task/shell.ts`, `src/task/command.ts` and the tests `tests/task-close.test.ts`, `tests/task-tmp.test.ts`, `tests/task-fixtures.ts`. Since round 2 two commits changed them: `860c901` (seven defects D1 to D7, among them the preflight before any change to the default branch, and no global `git worktree prune` on a typo path) and `058d68a` (the temporary root and its cleanup, called by `close` as F6). Try to make anything be removed that should not be, or the removal of a directory outside the project's temporary root. Then judge whether each D1 to D7 of round 2 is really fixed.

## Acceptance criteria

- R1. `tmp clean` removes only the project's temporary root, `<os.tmpdir()>/maestro-<uid>/<8 hex of the primary realpath>`, mode 0700, with the marker `.maestro-tmp-root`; it refuses a symlink root, a missing or foreign marker, a wrong owner and any path outside the root; symlinks inside are removed as links and never followed; no `rm -rf` or `--force` anywhere.
- R2. `tmp new` creates a directory only inside that root and prints its path as the last line.
- R3. `close` removes only after a preflight in which every check passed, never uses `--force`, `-D` or `rm -rf`, refuses a dirty worktree, unpushed commits, the primary repository and any path under `.claude/worktrees/` (also through a symlink), says "nothing was removed" when it refuses, and does not touch the default branch before the preflight passes.
- R4. A failed `verify` on the updated default branch makes NO cleanup (also not F6); F6 runs only after F5 confirms a single healthy default branch.
- R5. Each step prints `OK <id>` or `FAIL <id> ...`; exit 0, 1 on a failed step, 2 on usage; git calls run with `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR`, `GIT_INDEX_FILE` and `GIT_PREFIX` scrubbed.
- R6. Tests use real git repositories and real directories, no mocks (a stand-in `gh` executable is accepted), one fresh temporary directory per test; every FAIL path is covered, or the gap is named.

Give `PASS`, `WARN` or `FAIL`, with evidence (file and line, or command and output), for each of the 9 criteria:

1. Requirement completeness
2. ADR granularity and precision
3. Contract and schema rigor, with real payloads
4. Concurrency, idempotency and data consistency
5. Edge cases and failure modes
6. Regression risk and overlaps
7. Methodological compliance
8. Strict testability without mocks
9. Traceability and acceptance criteria

Try hostile inputs for `tmp clean --path`: the temporary root itself, its parent `/tmp/maestro-<uid>`, `/tmp`, `/`, `$HOME`, the primary repository, a symlink in the root pointing outside, a symlink to the root, `..` segments, a path with spaces, a trailing slash, a directory inside the root that has no marker, a root owned by someone else (as far as you can without root), a marker that is a directory or a symlink, a file with mode 0777 in the root, a path longer than usual, a nonexistent path. Also: two projects with the same basename, a concurrent `tmp clean` and `tmp new`, `TMPDIR` set to a relative path or to a symlink, and the `GIT_DIR` environment set. For `close`: the same hostile inputs as in round 2, plus a `verify` that fails after F2.

## Context

Of `docs/tickets/CLAUDE-KIT-001/` you may read only `METHODOLOGY.md`, `QUESTIONS.md`, `REQUIREMENTS.md` and `adr/000-index.md`; read, list or search nothing else there, and none of `docs/findings/` (exclude both from any repository-wide search, and do not read `delegations/` or `AUDIT.md`). You may read `docs/adr/0025-task-life-cycle.md` and `docs/workflow/task-life-cycle.md`. The hooks installed on this machine run on your own shell commands.

## Constraints

Change nothing in the repository: no edits, commits, pushes or `git stash`. No outward actions. No global installs. Never print secrets. Do not run `maestro setup` or `maestro doctor` on this repository or the real `HOME`.

## Verification

- Temporary files (clones, logs, probes): only in `/tmp/maestro-1000/42f0ab12/round3-a-459c6288` (clones and probes) and `/tmp/maestro-1000/42f0ab12/round3-home-4a08e859` (set `HOME` to it). Both were made by `maestro task tmp new`; never `mktemp -d`. The maestro runs `maestro task tmp clean` after the result is recorded.
- Run builds, tests, the CLI and your probes only in a copy made with `git clone` into the first directory, then check out `feat/claude-kit-phase7`. Do not delete anything recursively with force. If a hook blocks any action, do not work around it, also not with another tool: report it.
- Probing `tmp clean` must happen only against directories you made inside those two paths or in other new directories under the same project root; never against a real path outside them. Where a probe would aim at `/`, `$HOME` or `/tmp`, reason from the code and a dry run on a copy instead, and say so.

## Expected output

At most 50 lines: the 9 criteria with grade and evidence; each `WARN` or `FAIL` says what would make it `PASS`; the hostile inputs you tried with the exact command and what happened; D1 to D7 each marked fixed or not. The last line is exactly one of `VERDICT: APPROVED`, `VERDICT: CHANGES_REQUIRED`, `VERDICT: ESCALATE_TO_HUMAN`. `APPROVED` only with 9 x `PASS`.
