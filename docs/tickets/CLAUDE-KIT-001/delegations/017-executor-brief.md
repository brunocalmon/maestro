## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category D: remove the local model code and the `recommend` command. This step runs before
category C (backends and targets), not after it as the approved order says: `src/models/recommend.ts`
imports `src/backends/`, so removing C first would break the build. The change of order is recorded by
the maestro in `LOGBOOK.md`; category E (`task_types` config) follows C.

Background: categories A, F and B are removed. The `plan` command is gone, so `recommend` is the only
caller of the models code left in `src/cli.ts`. Re-verify every reference before editing.

Scope to remove (verify each path first):
- `src/models/` in full: `recommend.ts`, `ollama.ts`, `capacity.ts`, `context-window.ts`, `task-type.ts`.
  If the directory is then empty, remove it.
- `src/cli.ts`: the `recommend` command only: `USAGE_RECOMMEND`, its line in the top-level usage text,
  `formatRecommend`, its entry in the dispatch table and in `ALIASES`, and the imports that only it uses
  (`recommend`, `RecommendOverride`, `listOllamaModels`, `readCapacity`, `realContextWindowReader`,
  `resolveTaskType`, `ResolvedTaskType`, `readMaestroSection`, and `detectBackends` /
  `realBackendEnvironment` if and only if `recommend` was their last use in `cli.ts`).
  Keep every other command, and keep its usage text and output identical.
- Tests that cover only removed code: `tests/models-*.test.ts` (about 17 files), `tests/recommend-*.test.ts`,
  `tests/context-window.test.ts`, and the fixtures used only by them (`tests/models-fixtures.ts`,
  `tests/recommend-fixtures.ts`), if no kept test imports them. Check each file before deleting it.
  Delete a file only when every test in it covers removed code, and list each removed test with its count.
- Assertions in kept tests that name the `recommend` command (for example `tests/cli-help.test.ts`,
  `tests/mcp-surface.test.ts`, `tests/setup-surface.test.ts`, the expected command list): update only the
  assertion that names it. Do not weaken any other assertion.

Keep, even if they mention backends (category C does them later):
- `src/backends/` (`detect.ts`, `known.ts`) and `src/doctor.ts` (its backends layer). Do not change them.
- `src/targets/` and `src/setup/`.
- `config/` and `.maestro/config.yaml` `task_types` (category E).

## Acceptance criteria

1. `git grep -n -E "src/models|models/|recommend|RecommendOverride|listOllamaModels|readCapacity|realContextWindowReader|resolveTaskType|formatRecommend|USAGE_RECOMMEND" -- src tests scripts` returns nothing, except lines listed under "Residual" with a reason (the `task_types` config in `src/config/` is category E, so it is not a residual here).
2. `src/models/` does not exist.
3. `recommend` is not in the usage text, the dispatch table or `ALIASES` of `src/cli.ts`.
4. `npm run verify` exits 0. Report `Test Files` and `Tests` before and after. The count goes down by exactly the tests in the removed test files; list each removed file with its test count, and confirm that no other test was removed.
5. No assertion of a remaining test was weakened.

## Context

- Baseline: commit `2565a4e` (log of category B). Expected baseline: 185 test files, 519 tests. Confirm at the start with `npm run verify`.
- The approved Phase 1 plan: categories A, F, B, C, D, E. This step is D, run before C by the maestro's decision (see Task).
- The CI job `test` runs `npm run verify` on the PR; it must stay green.
- Category G (root and `docs/` text that mentions `recommend`, such as `README.md`, `PROJECT.md`, `docs/*.md`) is out of scope for this step. Do not edit those files.

## Constraints

- Behaviour changes only where the removal requires it. Every remaining command, its usage text and its output stay identical.
- No new comment that mentions the removal, the ticket or the category. Keep the language of each comment.
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `.maestro/`, `README.md`, `docs/README.md`, `AGENTS.md`, `PROJECT.md`.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version` exactly once, at the end. The current version is 2.1.44; it becomes 2.1.45. Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1 (before and after)
- `ls src/models` (expect "No such file or directory" after the change)
- `npm run verify` before any edit (baseline counts), then after the edits (exit code and the `Test Files` and `Tests` lines)
- `git diff --stat` and `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed, lines removed, files deleted.
- `## Removed`: each deleted file and each deleted test file with its test count.
- `## Changed`: one line per edited file with what changed.
- `## Residual`: remaining matches with path, line and reason. `none` if none.
- `## Kept on purpose`: files you kept, with the reason.
- `## Version`: old and new version.
- `## Verification`: trimmed output.
- `## Notes`: ambiguities for the maestro to decide. `none` if none.
