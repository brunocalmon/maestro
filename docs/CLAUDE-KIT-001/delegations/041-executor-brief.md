## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

Add the `Skill` tool to the default tool list of the `maestro` agent. A live session showed that without it the agent cannot load its skills.

1. `tests/setup-projects-agents.test.ts`, line 52: add `"Skill"` at the end of `MAESTRO_TOOLS`. Run that test and see it fail.
2. `src/config/schema.ts`, line 241: add `"Skill"` at the end of the maestro `tools` list.
3. `docs/workflow/spec.md`, line 403: add `Skill` at the end of that `tools` list.
4. Run `npm version patch --no-git-tag-version`, then `npm run verify`.

## Acceptance criteria

- The three lists end with `Skill`. The tools of `executor` and `antagonist` are unchanged.
- The new expectation failed before step 2.
- Version 2.1.60; `npm run verify` exits 0.

## Context

`scripts/check-version-checksum.mjs` requires the version bump after a change under `src/`.

## Constraints

Change nothing else. Do not commit, push or install global packages. Do not run `maestro setup`.

## Verification

`npm run verify`, output redirected to a scratchpad file; read its end.

## Expected output

At most 8 lines: each criterion pass or fail, test counts.
