# Brief 086 — executor (sonnet): fix the defects D1 to D7 of round 2 (antagonist 085)

Role: executor. Worktree: /home/bcalmon/Projects/maestro-wt-phase7 (branch feat/claude-kit-phase7). Do not commit or push. Never touch /home/bcalmon/Projects/maestro/.claude/worktrees/. Read `docs/tickets/CLAUDE-KIT-001/delegations/085-antagonist-result.md`. Tests first, real git, no mocks, one fresh temp directory per run; show each new test red before the fix. All probe directories you create are made inside the test's own temp directory and removed with the test (no `rm -rf` in shell: use Node `fs.rm` in test teardown).

Fix in `src/task/` (names refer to the report):
- D1: in `open`, check the worktree path with `lstat` (a dangling symlink counts as existing) before A5; and when `git worktree add -b` fails, remove the branch it just created (`git branch -d`, it is empty and equal to the default branch) so a retry works; report that. If removing the branch fails, say what remains and the command.
- D2: A0 refuses a worktree path that resolves inside the primary repository (after `realpath` of the existing ancestor), whatever the depth.
- D3: in `close`, treat a worktree as "already gone" only when `git worktree list --porcelain` has a registration for exactly that path that is prunable, and for that branch; any other nonexistent path is FAIL ("no such worktree registered") without pruning. Say in the docs that `git worktree prune` is global but only drops registrations whose directory is already missing.
- D4: scrub `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR`, `GIT_INDEX_FILE`, `GIT_PREFIX` from the environment of `runVerify` and of `gh` too.
- D5: A0 also refuses names `@` and any name starting with `refs/`.
- D6: in `close`, run the checks that do not depend on the merge (path guard with realpath, not the primary or a parent, primary clean, worktree on `--branch`, clean, no unpushed) BEFORE F2 and F3, so a refusal leaves the default branch untouched; keep F1 first (is it merged), keep "nothing removed" wording. The `branch -d` ancestor check stays after F2.
- D7: `docs/workflow/task-life-cycle.md` lists all known limits that ADR 0025 lists (false "unpushed", untested real `gh`, plus D3 prune note); correct both diagrams ("A5 FAIL" now leaves nothing: the branch is removed again; later failures leave the worktree and say so). Update ADR 0025 and `REQUIREMENTS.md` mapping if test names change.
- Tests for each: D1 (dangling symlink; read-only parent where the platform allows it, otherwise skip with a stated reason), D2, D3 (typo path, and the real prunable case), D4, D5, D6 (default branch unchanged after a refusal).
Finish with `npm run verify` and `npm version patch --no-git-tag-version`. Report files, red and green counts, anything not fixed.
