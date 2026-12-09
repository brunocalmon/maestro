## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Two corrections in how `maestro setup` and `maestro doctor` treat `.maestro/config.yaml`.

## Acceptance criteria

1. A config file with no content (empty, only comments, or a null document) is not an error: `setup` completes it with every default key, keeping any comments, and projects the agents as for a new project. `doctor` does not throw, writes nothing and reports the missing blocks. Files with a YAML syntax error, a duplicate key, a scalar or list as the whole file, or an alias to a missing anchor stay as they are today: reported, not modified.
2. A non-text item in the maestro's own `capability.skills` is reported as a profile problem; neither `setup` nor `doctor` throws. Check the other path properties of that profile the same way.
3. The spec (`docs/workflow/spec.md`) and any other text that says otherwise about an empty file match the behaviour.
4. You saw the new tests fail before the change; existing tests that expect an empty file to be refused are changed to the behaviour of 1. New patch version; `npm run verify` exits 0.

## Context

`loadConfig` is in `src/config/yaml.ts`, `backfillConfigFile` in `src/config/write.ts`, the maestro profile check in `src/agents/read.ts`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 10 lines: files changed, each criterion pass or fail, test counts, out-of-scope problems.
