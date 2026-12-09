## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Make the test `tests/doctor-maestro-layer.test.ts`, test "só WARN: exit 0; com um FAIL: exit 1",
independent of the machine it runs on. The CI run on `ubuntu` fails with `expected 1 to be +0`
at `expect(warnOnly.exitCode).toBe(0)` because the CI machine has no `code-review-graph` Python
tool, so `inspectDependencies` returns exit 1 for a missing dependency. Locally the tool is
installed, so the test passes here. The test's purpose is the maestro layer (WARN vs FAIL), not the
machine's dependencies.

Fix: in that test file, replace the real `defaultEnvironment()` (lines 60, 145, 153) with an injected
`Environment` stub in which every dependency is present: `resolveNpm` returns `"1.0.0"` for any name,
`resolveLocalPython` and `resolveOnPath` return `"1.0.0"`. Keep every assertion identical. Keep the
`allOkSubsystems` stub as it is.

Also check `tests/agents-doctor.test.ts:63`, which calls `inspectDependencies(defaultEnvironment(), root)`.
If that test asserts the exit code or depends on the machine's dependencies, apply the same stub there;
if it does not, leave it alone and say so in the report.

## Constraints

- Change only the tests needed. No `src/` change, so no version bump.
- Do not change any assertion. Only the environment argument changes.
- Do not weaken any assertion.
- No new comment that mentions CI, the ticket or this fix. A short comment that says the test injects its own environment is fine.
- Keep the code style of each file.
- Do not touch `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `node_modules/`.
- Do not use `npm install -g`, apt, `uv tool install`, or `maestro setup`. Do not write to `~/.claude`, `~/.config` or the host home.
- Edit files with the Read and Edit tools, not with Python or sed.

## Acceptance criteria

1. `npm run verify` exits 0. Report `Test Files` and `Tests` (baseline before this change: 197 files, 563 tests).
2. The test "só WARN: exit 0; com um FAIL: exit 1" passes when `code-review-graph` is NOT on the PATH. Prove it by running
   `env PATH="<the PATH without any directory that contains code-review-graph>" npx vitest run tests/doctor-maestro-layer.test.ts`
   (find the directories with `command -v code-review-graph` and remove them from PATH). Report the output.
3. The number of assertions in each file is unchanged. Report `git diff --stat` for the two files.

## Context

- The CI run is `gh run list --repo brunocalmon/maestro --branch feat/claude-only-workflow-kit`; the
  failing job is `test`, step `Verify (install, build, test)`.
- Baseline commit: `8878589` (category A removal of the Phase 1 plan).

## Verification

Run from the repository root and include trimmed output in the return:
- `npm run verify` (exit code and the `Test Files` and `Tests` lines)
- the PATH-without-`code-review-graph` run from Acceptance criterion 2
- `git diff --stat -- tests`
- `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed.
- `## Changed`: one line per edited test with what changed.
- `## agents-doctor`: whether that test was changed and why.
- `## Verification`: trimmed output.
- `## Notes`: anything ambiguous. `none` if none.
