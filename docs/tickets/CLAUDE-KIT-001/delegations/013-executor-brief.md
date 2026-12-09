## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category A: remove the CLI commands `plan`, `run` and `report` and the code that only
serves them. This is the first of six removal steps of the approved Phase 1 plan (order A, F, B, C,
D, E). Each step is reviewed and committed by the maestro before the next one starts, so keep this
step to category A.

Background: the Claude-only kit delegates through Claude subagents, not through CLI backends or a
plan/run/report pipeline. The inventory that defines category A is `delegations/006-executor-result.md`,
section "A — CLI commands plan, run, report". That inventory predates later removals (context-mode,
specs, README generator, tags), so re-verify every reference before you edit. Line numbers in it may
have moved.

Scope to remove (verify each path first):
- `src/cli.ts`: usage constants for plan, run and report; their lines in the top-level usage text;
  `PLAN_FLAGS`; `formatPlan`, `formatRun`, `formatTelemetryReport`; their handlers in the dispatch
  table; their `ALIASES` entries. Keep every other command.
- `src/plan/assemble.ts`, `src/plan/render.ts`, `src/plan/run.ts`, `src/plan/store.ts`.
- Tests that cover only the removed commands: `tests/plan-command.test.ts`,
  `tests/run-command.test.ts`, `tests/telemetry-report.test.ts`, `tests/plan-assemble.test.ts`,
  `tests/plan-store.test.ts`, `tests/plan-approval.test.ts`, `tests/cli-run-gate.test.ts`.
  Check each file before you delete it: delete it only if every test in it covers removed code.

Keep, even if the inventory lists them under A (these are shared or used later):
- `src/plan/model.ts`: imported by `src/delegation/brief.ts` and `src/delegation/run.ts`. It is removed
  in category F, not here.
- `src/approval/*`: shared with `src/setup/run.ts` and `src/mcp/tool.ts`.
- `src/telemetry/trace.ts` and `src/telemetry/read.ts`: used by setup and doctor.
- `src/delegation/*`: category F.
- `src/telemetry/record.ts`, `store.ts`, `render.ts`: category B.
- `tests/cli-help.test.ts`, `tests/cli-spawn.test.ts`, `tests/cli-approval-real.test.ts`: keep them,
  but update only the assertions that name the removed commands. Do not weaken any other assertion.

## Constraints

- Behaviour changes only where the removal requires it. Every remaining command, its usage text and
  its output stay identical.
- No new comment that mentions the removal, the ticket or the category.
- Keep the code style of each file. Keep the language of each comment (many are in Portuguese).
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`.
- Do not touch the root `README.md` or `docs/README.md` in this step; they go in category G later.
- Do not change `.maestro/`, `package.json` or `package-lock.json` except as the version gate requires.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version`
  exactly once, at the end. The current version is 2.1.41 (or as `package.json` shows when you start;
  check it). Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.

## Acceptance criteria

1. `git grep -n -E "USAGE_PLAN|USAGE_RUN|USAGE_REPORT|formatPlan|formatRun|formatTelemetryReport|PLAN_FLAGS|readApprovedPlan|writeApprovedPlan|decidePlan" -- src tests scripts` returns nothing, except lines listed under "Residual" with a reason.
2. `src/plan/` contains only `model.ts` (kept for category F).
3. `plan`, `run` and `report` are not in the usage text, the dispatch table or `ALIASES` of `src/cli.ts`.
4. `npm run verify` exits 0. Report the test counts. The count goes down by exactly the tests in the removed test files; list each removed file with its test count, and confirm that no other test was removed.
5. No assertion of a remaining test was weakened to make it pass.

## Context

- Baseline before this step: commit `120cefa`, plus delegation 012's commit if the maestro has committed it.
  Verify at the baseline: 202 test files, 580 tests. Confirm the count at the start, before editing.
- The approved Phase 1 plan: categories A (plan/run/report), F (delegation), B (telemetry recording),
  C (backends and targets), D (models and recommend), E (task_types config). Order A, F, B, C, D, E.
- `src/cli.ts` previously had a `recommend` command under category D; it is kept in this step.

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1
- `ls src/plan` and the line count of `src/cli.ts` before and after
- `npm run verify` (exit code and the `Test Files` and `Tests` lines)
- `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed, lines removed, files deleted.
- `## Removed`: each deleted file and each deleted test file with its test count.
- `## Changed`: one line per edited file with what changed.
- `## Residual`: remaining matches with path, line and reason. `none` if none.
- `## Kept on purpose`: files from the inventory that you kept, with the reason.
- `## Version`: old and new version.
- `## Verification`: trimmed output.
- `## Notes`: ambiguities, for the maestro to decide. `none` if none.
