## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

A block of `.maestro/config.yaml` written with no value or as a scalar (for example `agents:`, `git:`, `maestro:`, or `executor: false` under `agents`) makes `maestro setup` throw. It must report the invalid block and continue.

## Acceptance criteria

- First reproduce the failure and list which shapes throw, for every top-level block and its nested blocks that `SCHEMA_KEYS` walks into.
- For each of those shapes `setup` completes and names the file, the block path and why it was not completed.
- The invalid block is left exactly as the person wrote it; missing keys of the other blocks are still added, and comments are kept.
- `maestro doctor` does not throw on the same files, reports the invalid block and writes nothing.
- A valid config behaves as today.
- You saw the new tests fail before the change.
- New patch version; `npm run verify` exits 0.
- `docs/findings/internal/FIND-INT-026-config-backfill-throws-on-empty-block.md` is moved with `git mv` to `docs/findings/archived/`, with its status and fix. Follow `docs/findings/README.md`.

## Context

`backfillConfigFile` is in `src/config/write.ts` and `mergeMissingKeys` in `src/config/yaml.ts`. Other readers of the file are in `src/agents/`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only this scope; do not add or remove config keys. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`; use new temporary directories. No global installs. Do not commit or push. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a file, read the end). `npm run build`, then run `setup` and `doctor` from `dist/cli.js` on a new temporary project with `git:` and `agents:` empty, with `HOME` set to another new temporary directory.

## Expected output

At most 15 lines: files changed, the shapes that threw, each criterion pass or fail, test counts, out-of-scope problems.
