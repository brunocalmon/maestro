## Role

Executor. You implement exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

The test suite leaves temporary directories in the system temporary directory and can fill it. Make each test run create everything under one directory of its own and remove that directory when the run ends. Prefer one central mechanism (for example a Vitest `globalSetup` that sets `TMPDIR`) over adding cleanup to each test file.

## Acceptance criteria

- After `npm run test:tdd`, the system temporary directory holds no new entry created by the suite. This includes entries created by subprocesses and shell scripts the tests start.
- The run directory is also removed when a test fails.
- Two runs at the same time do not remove each other's files.
- A run with `TMPDIR` already set creates its directory inside that `TMPDIR`.
- No test is skipped, removed or weakened. Same test count plus any you add.
- `npm run verify` exits 0.
- `docs/findings/internal/FIND-INT-030-tests-leave-temporary-projects-behind.md` is moved with `git mv` to `docs/findings/archived/`, with its status and a one-line description of the fix. Follow `docs/findings/README.md`.

## Context

The finding file above describes the problem. It names only `crs-ap-*`, but many prefixes are left behind (`hooks-`, `crs-sk-`, `crs-tr-`, `setup-` and others). Configuration is in `vitest.config.ts`. Fixtures use `mkdtempSync(join(tmpdir(), ...))`. `scripts/check-version-checksum.mjs` asks for a version bump only for changes under `src/` or `resources/`, which this task should not need.

## Constraints

Only this scope. Do not delete directories in `/tmp` that you did not create in your own check. Do not install anything globally. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. Do not commit or push. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`. Report out-of-scope problems; do not fix them.

## Verification

Make a new empty directory, run `TMPDIR=<that directory> npm run test:tdd` and show that it is empty afterwards. Then `npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, what the check directory held after the run, out-of-scope problems.
