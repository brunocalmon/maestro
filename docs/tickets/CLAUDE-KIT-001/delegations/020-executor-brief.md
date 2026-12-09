## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category E: remove the `task_types` configuration. Its only reader was `resolveTaskType`, which
category D removed (`6e37c91`). The maestro decided to remove the key rather than keep it as an unread
configuration block (decision recorded in `LOGBOOK.md`). Re-verify every reference before editing.

Scope to remove (verify each path first):
- `src/config/schema.ts`: the `TaskTypeRequirement` interface (with its doc comment), the `task_types` field of
  `MaestroSection`, the `"maestro.task_types"` entry of `SCHEMA_KEYS`, and the `task_types` default block with its
  comment (around lines 230-241). Keep the other `maestro` fields and their order.
- `src/config/read.ts`: `readMaestroSection`. Remove it only if nothing in `src/`, `tests/` or `scripts/` imports it
  after the change (confirm with grep); otherwise keep it and report.
- `.maestro/config.yaml`: remove the `task_types:` block (lines around 89-101). The maestro has decided this edit
  for this step; no other line of `.maestro/` changes.
- `tests/task-types-config.test.ts` (2 tests): delete the file; both tests read only `task_types`.
- `tests/agents-config-schema.test.ts`: remove the `task_types` branch of the `properties` function (the
  `if (group === "task_types")` block) and the comment sentence that names `task_types`. Keep the `subagents`
  exclusion and the rest of the function unchanged.

Keep:
- `src/config/` apart from the items above, and every other `maestro` field and default.
- `docs/`, `README.md`, `AGENTS.md`, `PROJECT.md`, `resources/`, `.claude/`: do not edit. If they mention
  `task_types` (grep), report each match under Notes; the maestro decides (category G).

## Acceptance criteria

1. `git grep -n -E "task_types|TaskTypeRequirement|task_type|context_window_min" -- src tests scripts .maestro` returns nothing.
2. `tests/task-types-config.test.ts` does not exist.
3. `npm run verify` exits 0. Report `Test Files` and `Tests` before and after. The count goes down by exactly 2 tests
   (the deleted file) plus any test you removed for another reason, which must be reported.
4. No assertion of a remaining test was weakened.
5. Parsing `.maestro/config.yaml` still works (covered by the test suite; report if a test fails because of the config edit).

## Context

- Baseline: commit `7ed6db2` (log of category C2). Expected baseline: 157 test files, 471 tests. Confirm at the start with `npm run verify`.
- The approved Phase 1 plan: categories A, F, B, D, C, E. Category E is the last removal step of Phase 1.
- The CI job `test` runs `npm run verify` on the PR; it must stay green.
- Category G (root and `docs/` text) is out of scope. `docs/` mentions are reported under Notes.

## Constraints

- Behaviour changes only where the removal requires it.
- No new comment that mentions the removal, the ticket or the category. Keep the language of each comment.
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `resources/`, `README.md`, `docs/README.md`, `AGENTS.md`, `PROJECT.md`.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version` exactly once, at the end. The current version is 2.1.47; it becomes 2.1.48. Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1 (before and after)
- `npm run verify` before any edit (baseline counts), then after the edits (exit code and the `Test Files` and `Tests` lines)
- `git diff --stat` and `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed, lines removed, files deleted.
- `## Removed`: each deleted file and each removed test with its count.
- `## Changed`: one line per edited file with what changed.
- `## Residual`: remaining matches with path, line and reason. `none` if none.
- `## Kept on purpose`: files you kept, with the reason.
- `## Version`: old and new version.
- `## Verification`: trimmed output.
- `## Notes`: ambiguities for the maestro to decide, including `docs/` matches. `none` if none.
