## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category C2: remove the antigravity target and the setup, layout, doctor and detection code that
exists only for it. This is the second half of category C (C1 was `ac89d74`, the backends). The kit is
Claude-only, so `claude-code` becomes the only target. Re-verify every reference before editing.

Scope to remove (verify each path first):
- `src/targets/antigravity.ts` (delete the file).
- `src/targets/registry.ts`: the antigravity import, its entry in the registry map, and its detection branch
  (the `antigravityAdapter.detectEvidence` check and the `target: "antigravity"` return). Keep the `claude-code`
  path and its result unchanged. Update the "no evidence" reason text so it no longer names `.gemini/`.
- `src/targets/adapter.ts`: the `hasAntigravity?` field of the target environment, if nothing reads it after the
  change.
- `src/setup/env.ts`: the `.gemini` directory check, the `hasAntigravity` field, and its entries in `files`. Keep
  the `.agents/` evidence only where `claude-code` detection still reads it (verify; the skills code reads
  `.agents/skills` for a different purpose and stays).
- `src/setup/layout.ts`: the `"antigravity"` option of `expectedLayout` and `assessConfiguration`. If the parameter
  is then only ever `"claude-code"`, remove the parameter and the branch; keep the `claude-code` output identical.
- `src/doctor/maestro.ts`: the `"antigravity"` option of `diagnoseMaestroProject`, the same way.
- `src/setup/run.ts`: the two `adapter.name === "claude-code" ? "claude-code" : "antigravity"` expressions (lines
  near 316 and 478), the `target` option of `runSetup` if it exists only for antigravity, and any antigravity-only
  branch. Keep the `claude-code` behaviour and its output identical.
- `src/mcp/root.ts:11`: remove the `.gemini` marker from `PROJECT_MARKERS`. Keep the other markers.
- Tests that cover only the antigravity target: `tests/setup-antigravity.test.ts` (11 tests): delete the file if every
  test in it is about the antigravity target; otherwise keep the kept tests and remove only the antigravity ones.
  Report each.
- Tests that mix a Claude Code case and an antigravity case: `tests/hooks-events-adapter.test.ts` (5 mentions),
  `tests/setup-instructions-direction.test.ts` (3), `tests/skills-projection.test.ts` (2),
  `tests/extensions-migrate-direction.test.ts` (2): remove only the antigravity tests or the antigravity arguments
  in them. Do not weaken any other assertion. Report each change before and after.
- Assertions in kept tests that name the removed `target` option or the antigravity layout: update only those.

Keep:
- `.agents/skills` handling in `src/skills/`, `src/setup/run.ts` (the skill projection), `src/setup/record.ts`,
  `src/targets/claude-code.ts`. These are the skills feature, not the target.
- `src/setup/readme.ts`, `docs/`, `README.md`, `AGENTS.md`, `PROJECT.md` (category G).
- `.maestro/` and `resources/`: do not edit. If they mention the antigravity target (for example a `target` value or an
  `antigravity` entry in `.maestro/extensions.json`), report each match under Notes; the maestro decides.

## Acceptance criteria

1. `git grep -n -i -E "antigravity|hasAntigravity|\.gemini|\"antigravity\"" -- src tests scripts` returns nothing, except lines listed under "Residual" with a reason.
2. `src/targets/antigravity.ts` does not exist.
3. The `claude-code` setup, layout, doctor and detection results are identical before and after (the kept tests pass without changed expectations, except those named in the report).
4. `npm run verify` exits 0. Report `Test Files` and `Tests` before and after. List each removed test file or removed test with its count, and confirm that no other test was removed.
5. No assertion of a remaining test was weakened.

## Context

- Baseline: commit `ac89d74` (category C1). Expected baseline: 158 test files, 475 tests. Confirm at the start with `npm run verify`.
- The approved Phase 1 plan: categories A, F, B, D, C (C1 then C2), E. The maestro decided D before C and split C.
- The CI job `test` runs `npm run verify` on the PR; it must stay green.
- The target is "Claude-only" by ADR 0010 (`docs/tickets/CLAUDE-KIT-001/adr/0010-claude-only.md`). Read it only if a decision is unclear.

## Constraints

- Behaviour changes only where the removal requires it. The `claude-code` output stays identical.
- No new comment that mentions the removal, the ticket or the category. Keep the language of each comment.
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `.maestro/`, `resources/`, `README.md`, `docs/README.md`, `AGENTS.md`, `PROJECT.md`.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version` exactly once, at the end. The current version is 2.1.46; it becomes 2.1.47. Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1 (before and after)
- `ls src/targets` (expect `antigravity.ts` absent after the change)
- `npm run verify` before any edit (baseline counts), then after the edits (exit code and the `Test Files` and `Tests` lines)
- `git diff --stat` and `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed, lines removed, files deleted.
- `## Removed`: each deleted file and each removed test with its count.
- `## Changed`: one line per edited file with what changed (for kept tests, the exact assertion or argument changed).
- `## Residual`: remaining matches with path, line and reason. `none` if none.
- `## Kept on purpose`: files you kept, with the reason.
- `## Version`: old and new version.
- `## Verification`: trimmed output.
- `## Notes`: ambiguities for the maestro to decide, including matches in `.maestro/` and `resources/`. `none` if none.
