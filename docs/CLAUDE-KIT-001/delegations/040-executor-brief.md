## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

`maestro doctor` must write nothing. Today `src/doctor/subsystems.ts` runs `code-review-graph status`, which creates `.code-review-graph/graph.db` and `.code-review-graph/.gitignore` in a project that has no graph.

## Acceptance criteria

- When `<root>/.code-review-graph/graph.db` does not exist, the probe runs `code-review-graph --version` and never `status`. A result of exit 0 is `OK`, and its detail says that there is no graph yet, with the version output.
- When the file exists, the probe runs `status`, as today.
- A missing binary is still `ABSENT`; a failing or timed-out command is still `FAIL`.
- The `skills` probe is unchanged.
- Tests cover both cases with the injected executor. You saw the new test fail before the change.
- Text that describes the probe (for example the comment on `subsystems` in `src/doctor.ts`) stays true.
- New patch version; `npm run verify` exits 0.

## Context

`subsystemSpecs(root)` already receives the project root. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only this scope. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`; use new temporary directories. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a scratchpad file, read the end). `npm run build`, then in a new `git init` temporary directory run `env -i HOME=<another temporary directory> PATH="$PATH" node /home/bcalmon/Projects/maestro-wt-phase4/dist/cli.js doctor` and show that no file was created outside `.git`.

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, the result of the temporary directory check, out-of-scope problems.
