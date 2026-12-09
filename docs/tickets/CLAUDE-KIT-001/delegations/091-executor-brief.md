## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first: write each failing test, run it, see it fail for the right reason ONE defect at a time, then fix, then see it pass. Do not change a test's setup after its red run; if you must, say so in the report.

## Task

Fix the defects of `docs/tickets/CLAUDE-KIT-001/delegations/090-antagonist-result.md` (read it first). Decisions taken by the human:

- R3-7: the F6 label must be unique per exact branch: the simplified name (as `taskLabel` today) plus 6 hex characters of the sha1 of the exact branch name. `tmp new` must be able to compute it from the branch (for example `tmp new --branch <name>`), so agents never build the label by hand; keep `--label` working. `close` F6 removes only directories carrying that label. Branches `Feat_X`, `feat-x` and `feat/x` must get three different labels; a plain `--label feat-x` directory and the default-label directories must survive a `close` of any of them.
- N1: no deadlock. The preflight must accept "the worktree registration and the directory are already gone and the branch is merged": it deletes only the branch with `git branch -d`, runs F5 and F6, and does not require a prunable registration. A manual `git worktree prune` or `remove` before `close` must therefore still let `close` finish. When other stale registrations exist, the refusal message must not tell the human to run a global prune that breaks this task; it names the exact registrations and says what to do. Cover with a test: two stale registrations, then a prune, then `close` completes.
- N2: `--allow-ignored <path>` (repeatable) on `task close`. The preflight (F1b) refuses while any ignored path in the worktree is not named (a top-level path as `git status --porcelain --ignored` prints it, `node_modules/` and `node_modules` both accepted). Without the flag, the message lists the paths found and prints the ready command, for example `maestro task close ... --allow-ignored node_modules`. No `--force`, no built-in allow list; a `.env` stays protected until named. Strict flag parsing: a missing value or an unknown flag exits 2. Update `--help` and usage text.
- N3: fix `docs/adr/0025-task-life-cycle.md` and `docs/workflow/task-life-cycle.md` (F6 scope, the unique label, N1 recovery, `--allow-ignored`, diagrams, "known limits" honest about them, and N4: if the repository is moved, its old temporary root is orphaned and harmless). Also the rules block (`src/extensions/router.ts`), `resources/skills/delegate/SKILL.md`, the briefing template and `REQUIREMENTS.md` (map R3-7, N1 to N3 to tests).

## Constraints

Real git repositories and real directories in tests, no mocks (the stand-in `gh` is accepted), a fresh temporary directory per test. No `--force`, `-D` or `rm -rf` in the code. Small and direct changes (SOLID, DRY, YAGNI, KISS). Do not touch `guard-destructive`. Bump the version with `npm version patch --no-git-tag-version`. Do not commit or push: the maestro commits. No Co-Authored-By trailer anywhere.

- Temporary files only in the directory printed by `maestro task tmp new` (the maestro made one for you: ask for its path with `node dist/cli.js task tmp new --label 091-work` after `npm run build`); never `mktemp -d`. The maestro runs `maestro task tmp clean` afterwards.
- Tests may remove their own fixtures with `fs.rm` in teardown; a shell `rm -rf` is stopped by a hook: do not work around it, report it.

## Verification

`npm run verify` exit 0 at the end, and `git status` shows only the intended files.

## Expected output

At most 40 lines: per defect what changed and the test that proves it (name, red then green, and whether red was clean); the label format chosen; anything unsure or not fixed; the final `npm run verify` result and the files changed.
