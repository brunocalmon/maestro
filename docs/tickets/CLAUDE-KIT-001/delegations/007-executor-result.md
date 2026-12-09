## Result
- Status: blocked
- Change: None. I edited no file. The two AC-007 assertions are correct as written. They match the requirement, and the generator violates it, so the fault is in the product code and not in the test.

## Verification
- `npx vitest run tests/setup-readme-homepage.test.ts` → not run, since nothing changed. `baseline-verify.txt` records the two AC-007 failures.
- `git diff --name-only` → unchanged by me. I made no edits.
- `npm run verify` → not run. The last recorded result is `Tests 2 failed | 595 passed (597)`.

## Blocked
- Reason: The requirement says a missing README must get a generic placeholder. `ensureReadmeHomepage` instead writes maestro's own README.
  - Code: `src/setup/readme.ts:5` starts `DEFAULT_ROOT_README` with `# Maestro (\`@brunocalmon/maestro\`)`. The constant also holds maestro's CLI command table and package details. `ensureReadmeHomepage` writes it at `src/setup/readme.ts:123`, when `README.md` does not exist.
  - Requirement: `specs/planned/0021-extensao-maestro-para-governar-documentacao-docs-e-readme-gerada-pelo-project-framework-em-projetos-consumidores/spec.md`.
    - Line 400, FR-003: create a generic placeholder README "sem inventar nome, descrição ou conteúdo específico do projeto-alvo", with an index section for `docs/README.md` and a notice that filling it in is pending.
    - Line 429: replace `DEFAULT_ROOT_README` with a generic placeholder "sem qualquer menção a 'maestro'".
    - Line 221: AC-007, "README ausente recebe placeholder genérico".
    - Line 67: the placeholder has only the index section and a notice to fill in the title and description.
  - Tests: `tests/setup-readme-homepage.test.ts:58-82` expects no "maestro", "@brunocalmon" or "framework" in the content. It also expects `docs/README.md` and the text "fill in the (project )?(title|name) and description". Both match FR-003, so the tests are correct.
  - Status: the spec is still in `specs/planned/`, so the generator change was never implemented. Commit `4ddc68d` ("Remove embedded Specsfy integration") only edited text inside the maestro-specific README. Changing the tests would make them describe the behaviour FR-003 forbids.
- Options for the human:
  1. Fix the product code: change `src/setup/readme.ts` to a generic placeholder per spec 0021 FR-003, and keep the tests unchanged. This means lifting the "do not touch `src/`" constraint for this delegation.
  2. Change the requirement: amend spec 0021 FR-003 and AC-007 so that maestro's own README is the intended default. Then rewrite the two tests to assert that. This reverses the documented decision at spec line 67.
