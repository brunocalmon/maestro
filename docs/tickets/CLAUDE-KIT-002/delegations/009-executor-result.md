# Delegation 009 — executor result

**Model:** sonnet. Version 2.1.125. `npm run verify` exit 0 (211 files, 2415 tests).

- Fix: the shared read in `src/config/yaml.ts` checks the bytes with `isUtf8`; a non-UTF-8 config is `not read: is not valid UTF-8`. `config sync`, the backfill and `context` follow.
- RED: 3 failed, 117 passed. GREEN: 120 passed.
- ADR 0035 (contract, consequence, comment movement) and ADR 0036 (unreadable reason) updated; no Decision sentence or status.
- Criterion "no writer of the config" partly met: `src/docs/migrate.ts`, out of scope, still corrupts such a file (F-08).
- Also reported: `src/agents/read.ts` decodes without the check, with no write on that path; unlisted comment layout changes (F-09).
