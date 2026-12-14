# Delegation 011 — executor result

**Model:** sonnet. Version 2.1.126. `npm run verify` exit 0 (211 files, 2418 tests).

- Fix: the default read in `src/config/yaml.ts` decodes as before; a new `filesToRewrite` reader refuses non-UTF-8 bytes. Strict: `config sync`, the backfill, `context` and the config line of `doctor`. Lenient: `workflow.ts`, `agents/project.ts`, `setup/layout.ts`, `agents/read.ts`.
- RED (final tests against the previous HEAD): 3 failed, 87 passed. GREEN: 123 passed.
- ADR 0035 and 0036: the rule is about writing; contracts and consequences only.
- Deviations: the test also sets `docs.adr`, which does not follow `docs.root` by default; `doctor` keeps its `not read` line, though it writes nothing.
- Out of scope: a value with invalid bytes reaches readers with U+FFFD, as before the ticket; `docs migrate` (F-08).
