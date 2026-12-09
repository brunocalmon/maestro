## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category F: remove the delegation runtime (CLI backends, spawn, gate, tool selection,
behaviour file, brief and run) and the plan model it depends on. This is the second of six removal
steps of the approved Phase 1 plan (order A, F, B, C, D, E). The maestro reviews and commits this step
before the next one starts, so keep it to category F.

Background: the Claude-only kit delegates through Claude subagents, not through CLI backends. Category A
(`plan`, `run`, `report` in the CLI) is already removed in commit `8878589`. Re-verify every reference
before editing.

Scope to remove (verify each path first):
- `src/delegation/` in full: `behavior.ts`, `brief.ts`, `run.ts`, `cli-behavior-file.ts`, `cli-gate.ts`,
  `cli-select.ts`, `cli-spawn.ts`, `cli-tools.ts`, and `cli-backends/` (`adapter.ts`, `agy.ts`, `claude.ts`,
  `codex.ts`, `goose.ts`, `pi.ts`, `registry.ts`).
- `src/plan/model.ts`. It was kept in category A because `src/delegation/brief.ts` and
  `src/delegation/run.ts` import it. Once those are gone, it has no importer; remove it. If `src/plan/`
  is then empty, remove the directory.
- Tests that cover only removed code. Check each file before deleting it; delete it only if every test in
  it imports or exercises removed code:
  `tests/delegation-behavior.test.ts`, `tests/delegation-brief.test.ts`, `tests/delegation-runtime.test.ts`,
  `tests/delegation-fixtures.ts` (a helper, delete only if no kept test imports it),
  `tests/cli-behavior-file.test.ts`, `tests/cli-run-gate.test.ts`, `tests/cli-run-tools.test.ts`,
  `tests/cli-select.test.ts`, `tests/cli-spawn.test.ts`, `tests/cli-backends-adapter.test.ts`.
- `tests/telemetry-record.test.ts` imports `runDelegation` from `src/delegation/run`. Its tests exercise
  the telemetry recording of a removed runtime. Category B owns telemetry recording, so do not rewrite it
  here: delete it only if all of its tests depend on the removed runtime, and list each test you remove.
  If any test in it does not depend on removed code, keep that test, and report the case in Notes.

Keep (verify and report if any of these import removed code):
- `src/telemetry/record.ts`, `store.ts`, `render.ts` (category B).
- `src/approval/*` (shared with `src/setup/run.ts` and `src/mcp/tool.ts`).
- `src/telemetry/trace.ts` and `src/telemetry/read.ts` (used by setup and doctor).
- `tests/cli-help.test.ts`, `tests/cli-approval-real.test.ts`. Update only assertions that name removed
  commands or modules; do not weaken any other assertion.
- `src/cli.ts`: no change expected. If it imports removed code, remove only that import and its use.

## Acceptance criteria

1. `git grep -n -E "src/delegation|cli-backends|runDelegation|buildBrief|cli-spawn|cli-select|cli-gate|cli-tools|cli-behavior-file|plan/model|withTemporaryAgentsFile" -- src tests scripts` returns nothing, except lines listed under "Residual" with a reason.
2. `src/delegation/` does not exist. `src/plan/` does not exist.
3. `npm run verify` exits 0. Report `Test Files` and `Tests` before and after. The count goes down by exactly the tests in the removed test files. List each removed test file with its test count, and confirm that no other test was removed.
4. No assertion of a remaining test was weakened to make it pass.

## Context

- Baseline commit: `cd7dff6` (working agreement records), on top of `8878589` (category A) and `99e6cd8` (CI fix). Expected baseline from category A: 197 test files, 563 tests; confirm at the start.
- The approved Phase 1 plan: categories A (plan/run/report), F (delegation), B (telemetry recording), C (backends and targets), D (models and `recommend`), E (`task_types` config). Order A, F, B, C, D, E.
- The CI job `test` runs `npm run verify` on the PR; it must stay green. Do not rely on the machine's installed tools in any test you keep.

## Constraints

- Behaviour changes only where the removal requires it. Every remaining command, its usage text and its output stay identical.
- No new comment that mentions the removal, the ticket or the category. Keep the language of each comment (many are in Portuguese).
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `.maestro/`.
- Do not touch the root `README.md`, `docs/README.md` or `AGENTS.md`; they go in category G later.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version` exactly once, at the end. The current version is 2.1.42; it becomes 2.1.43. Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.
- Use the Read and Edit tools for edits; deletions with `rm` on the exact paths listed above are allowed.

## Verification

Run from the repository root and include trimmed output in the return:
- `npm run verify` before any edit (baseline counts), then after the edits (exit code and the `Test Files` and `Tests` lines).
- the grep in Acceptance criterion 1.
- `ls src/delegation src/plan` (expect "No such file or directory" for both after the change).
- `git diff --stat` and `git status --short` (no commit, no `git add`).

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
