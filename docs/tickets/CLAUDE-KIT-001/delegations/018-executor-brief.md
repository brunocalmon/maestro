## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Phase 1, category C1: remove the non-Claude agent backend detection and its informative layer in the
doctor. This is the first half of category C (backends and targets), which the maestro split in two:
C1 here (backends), C2 later (the antigravity target and the setup configuration that depends on it).
Category D (`recommend`) is removed (`6e37c91`), so `src/backends/` has no importer in the models code.

Background: the kit is Claude-only, so no non-Claude backend (`pi`, `agy`, `codex`, `goose`, `dsh`,
`cursor-agent`) is detected, listed or supported any more. Re-verify every reference before editing.

Scope to remove (verify each path first):
- `src/backends/` in full: `detect.ts` (`realBackendEnvironment`, `detectBackends`, `BackendEnvironment`,
  `BackendResult`) and `known.ts` (`SUPPORTED_AGENT_BACKENDS`, `KNOWN_AGENT_BACKENDS`). Remove the directory.
- `src/doctor.ts`: the import of `src/backends/detect.js`, the `backendEnv` parameter with its default, and
  the informative layer that lists each backend from `detectBackends` (the loop starting near line 120,
  with its comment). Keep every other doctor layer and its output identical.
- Tests that cover only the backends code: `tests/backends-*.test.ts` (9 files) and `tests/backends-fixtures.ts`
  (delete the fixture only if no kept test imports it). Check each file before deleting it; delete a file only
  when every test in it covers removed code. List each removed test with its count.
- Assertions in kept tests that name the backend layer or its output (for example in `tests/doctor-ok.test.ts`,
  `tests/doctor-missing.test.ts`, `tests/doctor-camada-agent-texto.test.ts`): update only the assertion that
  names the removed layer. Do not weaken any other assertion. Report each change.
- `src/config/schema.ts:95-96`: the `cli_backend` field (its comment names `SUPPORTED_AGENT_BACKENDS`). Remove
  the field only if nothing in `src/` reads it after the removal (confirm with grep). If `.maestro/config.yaml`
  or the defaults in `src/config/schema.ts` contain it, do not edit `.maestro/`; report it under Notes.
- `src/approval/registry.ts:14`: a comment names `BackendEnvironment`. Change the comment to name the
  injection pattern without the removed type. Keep its language.

Keep (category C2 or E, or kept on purpose):
- `src/targets/` (including `antigravity.ts`) and `src/setup/` (`env.ts`, `layout.ts`, `run.ts`). C2 owns them.
- `tests/setup-antigravity.test.ts`, `tests/hooks-events-adapter.test.ts`, `tests/setup-instructions-direction.test.ts`,
  `tests/extensions-migrate-direction.test.ts`, `tests/skills-projection.test.ts`: C2. Do not change them here.
- `tests/trace-*.test.ts`: the word "backend" there, if any, is not the removed module; check and leave them unless
  they import `src/backends/`.
- `config/` and `.maestro/` (except as the constraints say).

## Context

- Baseline: commit `6e37c91` (category D). Expected baseline: 168 test files, 488 tests. Confirm at the start with `npm run verify`.
- The approved Phase 1 plan: categories A, F, B, D, C, E (D before C by the maestro's decision, logged).
- The CI job `test` runs `npm run verify` on the PR; it must stay green.
- Category G (root and `docs/` text that mentions backends, such as `README.md`, `PROJECT.md`, `docs/*.md`) is out of scope. Do not edit those files.

## Acceptance criteria

1. `git grep -n -E "src/backends|backends/|SUPPORTED_AGENT_BACKENDS|KNOWN_AGENT_BACKENDS|detectBackends|realBackendEnvironment|BackendEnvironment|BackendResult" -- src tests scripts` returns nothing.
2. `src/backends/` does not exist.
3. The doctor's output for every layer other than the removed backend layer is identical (the doctor tests that remain pass without changed expectations except the ones named in Notes).
4. `npm run verify` exits 0. Report `Test Files` and `Tests` before and after. List each removed test file with its test count and confirm that no other test was removed.
5. No assertion of a remaining test was weakened.

## Constraints

- Behaviour changes only where the removal requires it.
- No new comment that mentions the removal, the ticket or the category. Keep the language of each comment.
- Do not change `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `.claude/skills/`, `.claude/agents/`, `.maestro/`, `README.md`, `docs/README.md`, `AGENTS.md`, `PROJECT.md`.
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version` exactly once, at the end. The current version is 2.1.45; it becomes 2.1.46. Do not bump again.
- Do not run `maestro setup` or any command that writes to the host home, `~/.claude`, `~/.config` or `/home`.
- Do not use `npm install -g`, apt or `uv tool install`.

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1 (before and after)
- `ls src/backends` (expect "No such file or directory" after the change)
- `npm run verify` before any edit (baseline counts), then after the edits (exit code and the `Test Files` and `Tests` lines)
- `git diff --stat` and `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed, lines removed, files deleted.
- `## Removed`: each deleted file and each deleted test file with its test count.
- `## Changed`: one line per edited file with what changed (for doctor tests, the exact assertion changed, before and after).
- `## Residual`: remaining matches with path, line and reason. `none` if none.
- `## Kept on purpose`: files you kept, with the reason.
- `## Version`: old and new version.
- `## Verification`: trimmed output.
- `## Notes`: ambiguities for the maestro to decide, including whether `cli_backend` appears in `.maestro/config.yaml`. `none` if none.
