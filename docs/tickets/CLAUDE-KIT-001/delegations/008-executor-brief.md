# 008 — executor brief (Phase 1, commit 0: generic README placeholder per spec 0021 FR-003)

## Role

You are the **executor** for the Maestro repository, acting as a clean-session subagent. You have no memory of earlier sessions. You implement one narrow change, verify it, and report. You do not commit, push or create branches.

## Task

Change `ensureReadmeHomepage` so that a missing `README.md` receives a **generic placeholder**, as required by spec 0021 FR-003, instead of maestro's own README. The tests in `tests/setup-readme-homepage.test.ts` are the reference and must not be edited.

## Acceptance criteria

1. Only `src/setup/readme.ts` changes (plus any file under `src/` that the change strictly requires; list each one you touched and why). No file under `tests/`, `docs/`, `specs/`, `resources/` or the root changes.
2. `DEFAULT_ROOT_README` (or its replacement) contains no mention of `maestro`, `@brunocalmon` or `framework` (case-insensitive), and contains an index section for `docs/README.md` and the notice that the title and description are pending (regex used by the test: `fill in the (project )?(title|name) and description`).
3. `npx vitest run tests/setup-readme-homepage.test.ts` passes completely, including the two AC-007 tests that were failing.
4. Any other test that fails because it expected maestro's own README text is reported, with its name and `path:line`. Do not edit it. Report it and stop there.
5. Keep the generator's other behaviour (when the file exists, it is left alone; the write happens only when `README.md` is missing) unchanged. Check this in the code and report the `path:line`.

## Context

- Repository (absolute path): `/home/bcalmon/Projects/maestro-wt-claude-kit` (branch `feat/claude-only-workflow-kit`).
- Generator: `src/setup/readme.ts`. `DEFAULT_ROOT_README` starts at `src/setup/readme.ts:5` with `# Maestro (\`@brunocalmon/maestro\`)` and includes the CLI command table. `ensureReadmeHomepage` writes it at `src/setup/readme.ts:123` when `README.md` is missing.
- Requirement: `specs/planned/0021-extensao-maestro-para-governar-documentacao-docs-e-readme-gerada-pelo-project-framework-em-projetos-consumidores/spec.md`, FR-003 (line 400), line 429 ("sem qualquer menção a 'maestro'"), line 67 (only the index section and the notice to fill in the title and description), AC-007 (line 221).
- Tests (the reference, do not edit): `tests/setup-readme-homepage.test.ts:58-82`.
- This change may affect `src/setup/readme.ts` content that the Phase 1 removal plan also targets (category C, commit 4). Keep the change minimal. Do not remove unrelated code in this delegation.

## Constraints

- Edit only `src/setup/readme.ts`, unless the change strictly requires one more file under `src/` (list it and justify it).
- Do not commit, stage, stash, or change branches.
- You may run `npx vitest run tests/setup-readme-homepage.test.ts` and `npx vitest run tests/setup-readme*.test.ts`. Do not run `npm install`, `npm ci` or `npm run build`. Running `npm run verify` is allowed, but report its output as is.
- Do not read anything under `docs/tickets/CLAUDE-KIT-001/` except this brief.
- Do not write outside the repository. Temporary files must not stay inside it.

## Verification

1. `npx vitest run tests/setup-readme-homepage.test.ts` → all pass.
2. `npx vitest run tests/setup-readme*.test.ts` → report the counts. List any failure by name.
3. `git -C /home/bcalmon/Projects/maestro-wt-claude-kit diff --name-only` → the list of changed files, which must match what you report.
4. `npm run verify` → report the final test counts line exactly.

## Expected output

Return **only** this Markdown structure, with no text before or after it:

```
## Result
- Status: done | blocked
- Files changed: list, with one reason each
- Change: before → after for the template and the generator, with `path:line`

## Verification
- `npx vitest run tests/setup-readme-homepage.test.ts` → one line
- `npx vitest run tests/setup-readme*.test.ts` → counts and any failing test names
- `git diff --name-only` → the file list
- `npm run verify` → the counts line

## Other failures (only if any)
- test name, `path:line`, what it expects

## Blocked (only if status is blocked)
- Reason and evidence (`path:line`).
```
