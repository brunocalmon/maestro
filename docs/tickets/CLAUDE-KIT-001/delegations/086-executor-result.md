# Result 086 — executor (sonnet): fixes D1 to D7 of round 2

Report of the subagent, shortened. `npm run verify`: exit 0, 181 files, 1648 tests (maestro re-ran it). Version 2.1.90. Tests: 22 new cases for D1 to D6, 16 red before the fix; `task-open` and `task-close` 63 of 63 green after.

- `shell.ts` `cleanEnv()` (git, `gh` and verify without `GIT_*`); `open.ts`: A0 refuses `@`, `refs/*` and a worktree path inside the primary, A5 uses `lstat`, a failed `git worktree add -b` removes the branch it created; `close.ts`: path and cleanliness checks run right after F1 and before F2 and F3, `branch -d` ancestor check after F2 and F3, "already gone" only for a prunable registration of exactly that path and branch.
- Docs: `task-life-cycle.md`, ADR 0025 and `REQUIREMENTS.md` updated, the known limits complete.
- Not tested: the failure of removing the branch after a failed `worktree add` (cannot be provoked with real git); the real `gh`.
