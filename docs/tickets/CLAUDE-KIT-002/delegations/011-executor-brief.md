## Role

executor

## Task

Fix one reproduced regression, test first (RED seen failing, then minimal GREEN).

Commit `cc20420` made the shared read of `.maestro/config.yaml` (`src/config/yaml.ts`) refuse bytes that are not valid UTF-8, to stop writes from corrupting the file. The refusal reached every reader. A project whose config is Latin-1 (one accented comment, all values ASCII) now has its `workflow` block ignored: with `workflow.docs.root: documentation`, `maestro ticket check` fails with `docs/tickets/<id>/ does not exist` under `docs/`, `ticket init` looks for templates under `docs/`, and `setup` creates a second docs tree there.

Required:

- A command that does not write the config reads a non-UTF-8 config as it did at commit `9fba1ca`.
- A command that writes the config (`config sync`, the backfill of `setup` and `doctor`, and any other writer that goes through this read) still leaves a non-UTF-8 file byte for byte.
- `maestro context` keeps its current output for such a file: it says why `config sync` cannot be used.
- List every caller of the shared read in your result, and say for each whether it is strict or not.
- Make ADR 0035 (and ADR 0036 if needed) say that the rule is about writing: contracts and consequences only, no Decision sentence or status.

`src/docs/migrate.ts` also corrupts such a file; it is a known issue outside this task.

## Acceptance criteria

- A test with a Latin-1 config and a custom `workflow.docs.root` failed before and passes now: `ticket check`, `ticket init` and `setup` use that root, create nothing under `docs/`, and the config bytes are unchanged.
- The existing byte-for-byte tests of `config sync` and the backfill still pass.
- `npm run verify` exits 0, with a new patch version (`package.json`, `package-lock.json`, `.version-checksum.json`).

## Context

`src/config/`, every caller of `loadConfig` and `loadConfigFile` under `src/`, `tests/config-sync.test.ts`, `tests/config-context.test.ts`, `tests/config-fixtures.ts`, `docs/adr/0035-*.md`, `docs/adr/0036-*.md`.

## Constraints

- Scope: those files, the tests of the commands named above and the version files. Record anything else in your result.
- Real files or complete canonical fixtures; no mocks. Never run `maestro setup` or `config sync` on the repository itself.
- Do not commit. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `PROGRESS.yaml`, `delegations/`.
- Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Truth stays in the repository; `/tmp` holds only what may be lost.

## Verification

```bash
npm run test:tdd -- tests/config-sync.test.ts tests/config-context.test.ts
npm run verify
```

## Expected output

The files changed, the caller list, RED and GREEN, the `verify` summary, deviations and anything out of scope.
