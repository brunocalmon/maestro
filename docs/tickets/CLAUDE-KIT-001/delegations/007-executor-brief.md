# 007 — executor brief (Phase 1, commit 0: FIND-INT-006, fix the failing AC-007 tests)

## Role

You are the **executor** for the Maestro repository, acting as a clean-session subagent. You have no memory of earlier sessions. You implement one narrow change, verify it, and report. You do not commit, push or create branches.

## Task

Make the two failing AC-007 tests in `tests/setup-readme-homepage.test.ts` match the current, intended behaviour of the README homepage generator, without changing any file under `src/`. The human has decided: "fix the test" (FIND-INT-006, `docs/findings/internal/FIND-INT-006-baseline-verify-falha-no-readme-homepage.md`). The expected behaviour must be derived from the code and the requirement tags in the test file, not invented.

## Acceptance criteria

1. Only `tests/setup-readme-homepage.test.ts` changes. `git diff --name-only` shows that one file and nothing else.
2. The two AC-007 tests (`does not mention maestro, its package name or its own commands`, and `still points to docs/README.md as the index and warns that title/description are pending`) pass.
3. Every other test in `tests/setup-readme-homepage.test.ts` still passes, with no assertion removed or weakened except the two AC-007 assertions that contradict the current behaviour.
4. The change keeps the AC-007 traceability comment (`// TRACEABILITY: US-002 FR-003 AC-007`).
5. If you cannot derive the expected content from the code and the requirement, do not guess: stop, and return the blocked output described below.

## Context

- Repository (absolute path): `/home/bcalmon/Projects/maestro-wt-claude-kit` (branch `feat/claude-only-workflow-kit`).
- The failing run is recorded in `docs/tickets/CLAUDE-KIT-001/baseline-verify.txt`: `Tests 2 failed | 595 passed (597)`, both in AC-007.
- The generator is `ensureReadmeHomepage` (find it with `rg -n "ensureReadmeHomepage" src`). The generated README for a root with only `docs/` contains `# maestro (\`@brunocalmon/maestro\`)`, while the test expects a generic placeholder.
- Read the generator code, the test file and the requirement text for `US-002 FR-003` (search `specs/` and `docs/` for `FR-003` and `AC-007`) before deciding anything.
- The human's decision is to fix the test. Your job is to make the test state the behaviour that the code and the requirement support. If the requirement says the placeholder must be generic and the code violates it, that is a product bug, not a test bug. Stop and report it as blocked, with the evidence.

## Constraints

- Edit only `tests/setup-readme-homepage.test.ts`. Do not touch `src/`, `resources/`, `package.json`, `.maestro/`, `docs/` or any other file.
- Do not commit, stage, stash, or change branches.
- You may run `npx vitest run tests/setup-readme-homepage.test.ts`. Do not run `npm install`, `npm ci` or `npm run build`.
- Do not read anything under `docs/tickets/CLAUDE-KIT-001/delegations/` (this brief excepted) or `docs/tickets/CLAUDE-KIT-001/AUDIT.md`.
- Do not write outside the repository. Temporary files must not be left inside it.

## Verification

1. `npx vitest run tests/setup-readme-homepage.test.ts` → all tests pass.
2. `git -C /home/bcalmon/Projects/maestro-wt-claude-kit diff --name-only` → only `tests/setup-readme-homepage.test.ts`.
3. `npm run verify` → report the result (it may still be red for other reasons; report the test counts exactly).

## Expected output

Return **only** this Markdown structure, with no text before or after it:

```
## Result
- Status: done | blocked
- Change: one paragraph describing each changed assertion, before → after, with the reason and the `path:line` evidence from the code and the requirement.

## Verification
- `npx vitest run tests/setup-readme-homepage.test.ts` → one line
- `git diff --name-only` → the file list
- `npm run verify` → the test counts line

## Blocked (only if status is blocked)
- Reason, evidence (`path:line`), and the two options the human must choose between.
```
