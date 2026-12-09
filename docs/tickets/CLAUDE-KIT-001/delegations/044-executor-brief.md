## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Two changes to the agent configuration in `.maestro/config.yaml`.

**A. Delete removed fields.** `maestro.execution` (`runtime`, `concurrency`), in the maestro profile and in the profile type, and any `task_types` leftover. In the maestro's own profile only, `maestro.cognition.model` and `maestro.capability.tools`. Delete them from the types, schema keys, defaults, validation, the code that reads or warns about them (`unusedValues` in `src/agents/project.ts`) and the tests. There is no compatibility with old files: no legacy reading, no warning, no migration, no old-config test. Remove them from this repository's `.maestro/config.yaml` by hand. `context_budget`, `reasoning_effort` and `maestro.instruction` stay.

**B. `maestro.subagents` is a full override.** Today it is validated and never projected.

- Empty: behaves as today, with `executor` and `antagonist` from `agents.*`.
- Filled: only the listed entries are projected as subagents; `agents.executor` and `agents.antagonist` are ignored. The maestro itself is still projected from `agents.maestro` and `maestro.instruction`.

## Acceptance criteria

1. Each entry declares `role: executor | antagonist` (a plain value) and `identity.name`. Any names, several entries per role. The other properties keep the existing `{ value, mode }` profile format.
2. A name is unique, is not `maestro`, and matches `^[a-z0-9][a-z0-9-]*$`.
3. Per entry: `cognition.model` and `capability.tools` are used; when absent, the factory default of its role. `identity.description` and `instruction.behavior` are paths to files; when absent or empty, the role's default text or `.maestro/subagents/<role>/behavior.md`. `instruction.additional_behavior`, when set, is appended.
4. The list is refused when an entry is invalid, when it has no executor, or when it has no antagonist. An antagonist that lists an editing tool (`Edit`, `Write`, `MultiEdit`, `NotebookEdit`) or `Agent`/`Task` is invalid. A refused list writes no agent file, changes no existing one, and `setup` completes and reports every reason. `doctor` reports the same reasons and writes nothing.
5. Every projected subagent of either role gets `omitClaudeMd: true`.
6. With a valid list, the `Agent` entry of the maestro's tools becomes `Agent(<listed names>)`, and the maestro's definition ends with a short generated section naming the subagents of each role and saying they replace `executor` and `antagonist`.
7. A file projected earlier for a name that is no longer declared is not deleted; `doctor` warns about it. The existing quarantine rule applies to every projected file.
8. You saw the new tests fail before the change. New patch version; `npm run verify` exits 0.

## Context

`src/config/schema.ts` (types, `SCHEMA_KEYS`, defaults), `src/agents/` (`project.ts`, `profile.ts`, `read.ts`, `diagnose.ts`, `seed.ts`), `src/setup/run.ts`, `src/doctor.ts`, `src/doctor/maestro.ts`. Tests: `tests/agents-*.test.ts` and others. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only this scope. Do not add other config keys. Do not edit `docs/`, skills or the texts under `resources/`; report which of them are now wrong. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`; use new temporary directories. No global installs. Do not commit or push. Keep the code small; reuse the existing projection path for both cases. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a file, read the end). `npm run build`, then run `setup` and `doctor` from `dist/cli.js`, with `HOME` set to a new temporary directory, on a new temporary project: once with an empty list, once with a valid list of two executors and one antagonist, once with a list that has no antagonist.

## Expected output

At most 20 lines: files changed, each criterion pass or fail, test counts, any choice you had to make that the criteria do not settle, texts now wrong, out-of-scope problems.
