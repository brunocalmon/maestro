## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category B: remove the multi-agent telemetry recording and reading code, which only the removed
`run`, `report` and delegation runtime used. This is the third of six removal steps of the approved Phase 1
plan (order A, F, B, C, D, E). The maestro reviews and commits this step before the next one starts.

Background: categories A (`8878589`) and F (`551626d`) are removed. Nothing in `src/` should import the
telemetry recording or rendering modules now. Re-verify before editing.

Scope to remove (verify each path first):
- `src/telemetry/record.ts` (`AgentTelemetryEntry`).
- `src/telemetry/store.ts` (`TELEMETRY_DIR`, `TelemetryRecord`, `readTelemetryRecord`, `appendTelemetryEntry`,
  and the comment that mentions `readApprovedPlan`).
- `src/telemetry/render.ts` (`renderTelemetry`).
- `tests/telemetry-store.test.ts` (3 tests) and `tests/telemetry-report.test.ts` (2 tests). Both cover only
  these modules; delete both files. Report each test count.

Keep:
- `src/telemetry/trace.ts` and `src/telemetry/read.ts`: used by setup and doctor. Do not change them.
- `tests/trace-*.test.ts`: they cover `readTrace`. Do not change them.
- Any file in `src/setup/`, `src/doctor*` or `src/approval/`.

## Acceptance criteria

1. `git grep -n -E "telemetry/(record|store|render)|appendTelemetryEntry|readTelemetryRecord|renderTelemetry|AgentTelemetryEntry|TELEMETRY_DIR|readApprovedPlan" -- src tests scripts` returns nothing.
2. The three files listed above do not exist. `src/telemetry/` still contains `trace.ts` and `read.ts`.
3. `npm run verify` exits 0. Report `Test Files` and `Tests` before and after. The count goes down by exactly the 5 tests in the two removed test files (plus the 2 files). Confirm no other test was removed.
4. No assertion of a remaining test was weakened.

## Context

- Baseline: commit `551626d` (category F), and `11c11a8` (log). Expected baseline: 187 test files, 524 tests
  (the executor of category F reported these counts; confirm at the start with `npm run verify`).
- Before the change, these importers exist: `tests/telemetry-store.test.ts` and `tests/telemetry-report.test.ts`
  only. `src/` has no importer of `record.ts`, `store.ts` or `render.ts` (confirm with grep).
- The CI job `test` runs `npm run verify` on the PR; it must stay green.
- Category G (root and `docs/` text that mentions telemetry, such as `README.md`, `docs/*.md`) is out of
  scope for this step. Do not edit those files.

## Constraints

- Behaviour changes only where the removal requires it.
- No new comment that mentions the removal, the ticket or the category. Keep the language of each comment.
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `.maestro/`, `README.md`, `docs/README.md`, `AGENTS.md`.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version` exactly once, at the end. The current version is 2.1.43; it becomes 2.1.44. Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1 (before and after)
- `ls src/telemetry`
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
