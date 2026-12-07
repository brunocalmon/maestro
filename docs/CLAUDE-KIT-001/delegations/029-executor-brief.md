## Role

Executor. You implement exactly the task below. You have no earlier context.

## Task

In `/home/bcalmon/Projects/maestro-wt-phase4`:

1. In `src/extensions/router.ts`, line 2, delete the text ` (ADR 001, Epic 2.2)`, so the line reads ` * Minimalist router — a "proxy one-liner": teaches the`. No ADR file with that number exists.
2. Run `npm version patch --no-git-tag-version`.
3. Run `npm run verify`, which also records the new version checksum.

## Acceptance criteria

- `git grep -n "ADR 001" -- src resources` prints nothing.
- The version is `2.1.49` in `package.json`, `package-lock.json` and `.version-checksum.json`.
- `npm run verify` exits 0.
- `git diff --name-only` lists only `src/extensions/router.ts`, `package.json`, `package-lock.json`, `.version-checksum.json`.

## Context

`scripts/check-version-checksum.mjs` fails the build when `src/` or `resources/` change without a version bump.

## Constraints

Change nothing else. Do not commit, push or install global packages. Do not run `maestro setup`. If a criterion cannot be met, stop and report it.

## Verification

Run the commands in the acceptance criteria. For `npm run verify`, redirect the output to a file under your scratchpad and read only its end.

## Expected output

At most 10 lines: each criterion with pass or fail, and the test file and test counts.
