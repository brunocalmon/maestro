## Role

Executor. You make exactly the edits below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

1. In `resources/agents/executor/behavior.md`, under `## Work`, replace "Write the failing test first, then the change that makes it pass." with "When the task changes code, write the failing test first, then the change that makes it pass." Re-wrap the paragraph to the file's line width.
2. In `resources/skills/ticket-verify/SKILL.md`, in the Sentinel prompt, replace "Change nothing." with "Change nothing in STG/PROD or in the code."
3. Run `npm version patch --no-git-tag-version`, then `npm run verify`.

## Acceptance criteria

- Both replacements are made; the version is `2.1.56`; `npm run verify` exits 0.
- `git diff --name-only` lists only the two files above, `package.json`, `package-lock.json` and `.version-checksum.json`.

## Context

`scripts/check-version-checksum.mjs` fails the build when `resources/` changes without a version bump.

## Constraints

Change nothing else. Do not commit, push or install global packages. Do not run `maestro setup`. If a criterion cannot be met, stop and report it.

## Verification

The commands above; redirect `npm run verify` to a scratchpad file and read only its end.

## Expected output

At most 8 lines: each criterion with pass or fail, and the test counts.
