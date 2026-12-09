## Role

Antagonist. Read-only, adversarial and pessimistic: look for what is wrong, missing or unproven. You have no earlier context. Work from the repository at `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`, only through a clone (see Verification).

## Task

Round 2. Judge `git diff main..HEAD -- . ':!docs/tickets/CLAUDE-KIT-001' ':!findings'` again. Since round 1 the commit after `d2b5b74` changed `src/task/*` and its tests and docs to fix six defects: `close` removed the worktree of another branch; the `.claude/worktrees/` guard was bypassed by a symlink; an inherited `GIT_DIR` made `open` act on the wrong repository; a dirty primary was found only after the removal; a failure after `git worktree add` left things behind while the diagram said nothing was created; invalid branch names failed only after the whole verify. Reproduce each of those with your own probes against the new code (they must now fail safely), then look hardest at what the fix may have broken: the preflight order, the realpath comparison (macOS-style `/private` aliases, trailing slashes, a worktree path that does not exist yet), the new A0 step, the stand-in `gh` used by tests, and any claim in the docs that is now wrong.

## Acceptance criteria

- R1. `task open`: on the default branch, equal to `origin`, clean tree, `verify` green on it, only then `git worktree add`, then a confirmation; stops at the first FAIL; never rewrites history.
- R2. `task close`: branch merged, default branch fast-forwarded with no conflict, `verify` green on the updated default branch, only then removal; a failing `verify` makes NO cleanup and prints the instruction to find the origin and open an issue.
- R3. Removal happens only after a preflight in which every check passed, and never uses `--force`, `-D` or `rm -rf`; refuses a dirty worktree, unpushed commits, the primary repository and any path under `.claude/worktrees/`; handles a worktree directory already gone.
- R4. Each step prints `OK <id>` or `FAIL <id> ...`; usage, `--help`, unknown flags (exit 2), exit 1 on a failed step.
- R5. Tests use real git repositories, no mocks, one fresh temporary directory per run; every FAIL path is covered.
- R6. `docs/adr/0025-task-life-cycle.md`, `docs/adr/0026-...`, `docs/workflow/task-life-cycle.md`, the rules block (`src/extensions/router.ts`), `resources/agents/maestro/behavior.md` and the two skills agree with the code, claim no enforcement that does not exist and list the known limits (squash merge, false "unpushed", untested `gh` path, `--verify` through `sh -c`, the tool cannot force the agent to call it). The mermaid diagrams are valid.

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

Try hostile inputs: branch names with spaces, `-` prefixes or `..`; a path with spaces or a symlink; a worktree path that is a parent of the primary repository; `--default-branch` set to the branch being closed; a detached HEAD; a remote that is missing or renamed; a branch merged but with local commits added afterwards; a `--verify` command with quotes or `;`; a dirty primary repository; two worktrees on the same branch; the `GIT_DIR` environment set.

## Context

Of `docs/tickets/CLAUDE-KIT-001/` you may read only `METHODOLOGY.md`, `QUESTIONS.md`, `REQUIREMENTS.md` and `adr/000-index.md`; read, list or search nothing else there, and none of `docs/findings/` (exclude both from any repository-wide search, and do not read `delegations/` or `AUDIT.md`). The hooks installed on this machine run on your own shell commands.

## Constraints

Change nothing in the repository: no edits, commits, pushes or `git stash`. No outward actions. No global installs. Never print secrets. Do not run `maestro setup` or `maestro doctor` on this repository or the real `HOME`.

## Verification

Run builds, tests, the CLI and your probes only in a copy made with `git clone` into a new directory from `mktemp -d`, then check out `feat/claude-kit-phase7`, with `HOME` set to another new temporary directory. Do not delete anything recursively with force: leave both and report their paths. If a hook blocks any action, do not work around it, also not with another tool: report it and the two paths.

## Expected output

At most 50 lines: the 9 criteria with grade and evidence; each `WARN` or `FAIL` says what would make it `PASS`; the hostile inputs you tried with the exact command and what happened. The last line is exactly one of `VERDICT: APPROVED`, `VERDICT: CHANGES_REQUIRED`, `VERDICT: ESCALATE_TO_HUMAN`. `APPROVED` only with 9 x `PASS`.
