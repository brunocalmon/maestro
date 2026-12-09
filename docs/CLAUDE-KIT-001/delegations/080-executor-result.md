# Result 080 — executor (sonnet): `maestro task open` and `maestro task close`

Report of the subagent, kept as returned (shortened only in the list of tests).

- Added `src/task/shell.ts`, `open.ts`, `close.ts`, `command.ts`; `tests/task-fixtures.ts` (real bare `origin`, a clone, a second clone, one fresh `mkdtemp` per test), `tests/task-open.test.ts` (9), `tests/task-close.test.ts` (10). Changed `src/cli.ts` (`task` in `COMMANDS`, `ALIASES`, `USAGE_TOP`), `package.json` and `package-lock.json` (2.1.86 to 2.1.87), `tests/mcp-surface.test.ts` and `tests/setup-surface.test.ts` (command list now includes `"task"`; no assertion weakened).
- Red first: both new files failed to load; after the code 2 of 19 failed on message wording and were fixed. `npm run verify`: exit 0, 181 files, 1604 tests (maestro re-ran it: same).
- Behaviours to know: a squash-merged branch passes F1 through `gh` MERGED but `git branch -d` refuses it, so F4 fails and `-D` is never used; the unpushed check counts commits not on any remote ref and can give a false FAIL when the remote branch was deleted after a squash merge; `--verify` runs through `sh -c`; `--worktree` equal to the primary repository or under `.claude/worktrees/` is refused in F4; the `gh` path is not tested (no GitHub remote in the fixtures).
