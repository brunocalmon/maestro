## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first: write each failing test, run it, see it fail for the right reason, then write the code, then see it pass. Do not change a test's setup after its red run; if you must, say so in the report.

## Task

Implement `maestro ticket init|status|check` and `maestro ticket progress set` exactly as `docs/adr/0027-maestro-ticket-and-progress-index.md` specifies (read it whole first; the seven open points are answered "as recommended"). Follow the shape of `src/task/` (read `src/task/command.ts`, `shell.ts`, `open.ts` and the tests `tests/task-fixtures.ts`, `tests/task-open.test.ts` for the style): code in `src/ticket/`, the command registered in `src/cli.ts`, usage and `--help` for each subcommand, strict flag parsing (unknown flag or missing value exits 2), output `OK <id>` / `FAIL <id> ...` / `WARN <id> ...`, exit codes as in the ADR, stops at the first FAIL for `init` and `progress set`; `check` reports every step. Keep it small and direct (SOLID, DRY, YAGNI, KISS); reuse the helpers of `src/task/` where the ADR allows, and do not change task behavior.

Tests in `tests/ticket-init.test.ts`, `tests/ticket-progress.test.ts`, `tests/ticket-status.test.ts`, `tests/ticket-check.test.ts` (and a fixtures file if needed): real directories and real git repositories, no mocks, one fresh temporary directory per test, every FAIL and WARN path of the ADR covered, including: init refuses an existing folder, a bad id, a bad mode and a missing template; nothing is overwritten; `progress set` replaces in place, orders by phase then category, writes atomically and refuses an invalid status; `status` prints `unknown (<file>: <why>)` for each missing datum and copies the prompt between the delimiters byte for byte; `check` L1 match rule, G3 branch rule, T1 to T4, exit codes 0, 1 and 2. Update the tests that list the command names (`tests/mcp-surface.test.ts`, `tests/setup-surface.test.ts`) and any other test the new command breaks; do not weaken a test to make it pass.

Also bump the version with `npm version patch --no-git-tag-version`. Add the entries to `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md` under a section "Ticket commands" mapping each requirement of the ADR to its test names.

## Constraints

No `--force`, `-D` or `rm -rf` in code. The ticket commands never touch git state (read only: no add, commit, checkout). Do not touch `guard-destructive`, the skills, the rules block or `behavior.md` (the next delegation does). Do not commit or push: the maestro commits. No Co-Authored-By trailer.

- Temporary files only in the directory printed by `node dist/cli.js task tmp new --label 092-work` (run `npm run build` first); never `mktemp -d`. Tests may remove their own fixtures with `fs.rm` in teardown; a shell `rm -rf` is stopped by a hook, do not work around it.

## Verification

`npm run verify` exit 0 at the end, and `git status` shows only the intended files. Run each new command by hand once in a scratch ticket folder under the temporary directory (init, progress set, status, check) and quote the real output in the report.

## Expected output

At most 40 lines: what you built and where, the tests per requirement (name, red then green, red clean or not), the real output of the four commands, anything in the ADR that was ambiguous or that you could not implement, the final `npm run verify` and the files changed.
