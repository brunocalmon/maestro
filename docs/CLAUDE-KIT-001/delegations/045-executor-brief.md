## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

**A.** Add a `workflow` block to `.maestro/config.yaml`, with plain values like the `agents` block:

| Key | Default | Valid |
| --- | --- | --- |
| `workflow.enabled` | `false` | boolean |
| `workflow.mode` | `local` | `full` or `local` |
| `workflow.ticket.pattern` | `^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+$` | a regular expression that compiles |
| `workflow.ticket.branch_prefix` | `feat/` | text |
| `workflow.ticket.split_prs` | `false` | boolean; true allows several sequential PRs per ticket |
| `workflow.docs.root` | `docs` | non-empty text |
| `workflow.docs.adr` | `docs/adr` | non-empty text |
| `workflow.antagonist.mandatory` | `true` | boolean |
| `workflow.test_lint.forbidden_patterns` | `["id-test"]` | list of regular expressions that compile |
| `workflow.test_lint.paths` | `["tests/**", "test/**", "**/*.test.*", "**/*.spec.*"]` | list of globs |

**B.** An antagonist entry of `maestro.subagents` whose tools include `*` is invalid, like one that lists an editing tool.

## Acceptance criteria

1. `setup` writes the block in a new project, with a short section comment, and adds missing keys to an existing file without changing present values or comments.
2. One reader returns the settings with the default for every absent key. An invalid value is reported with its key path and the default is used.
3. `setup` and `doctor` report each invalid value; neither throws; `doctor` writes nothing. The file is never rewritten to "fix" a value.
4. `src/setup/layout.ts` knows the `workflow` and `agents` blocks, and `doctor` warns when an existing config file lacks one.
5. With `workflow.antagonist.mandatory: false`, a `maestro.subagents` list with no antagonist is accepted and the maestro's generated subagent section has no empty line for that role. With `true` or an invalid value it is refused as today.
6. With an empty list, `mandatory` true and `agents.antagonist.enabled: false`, `setup` and `doctor` report the contradiction. Nothing else changes.
7. Task B has a test. You saw the new tests fail before the change.
8. New patch version; `npm run verify` exits 0.

No code consumes the other keys yet; do not build consumers.

## Context

`src/config/schema.ts` (types, `SCHEMA_KEYS`, defaults), `src/config/yaml.ts` (section comments, backfill, invalid blocks), `src/config/write.ts`, `src/agents/subagents.ts` and `project.ts`, `src/setup/layout.ts` and `run.ts`, `src/doctor/maestro.ts`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only this scope. Do not edit `docs/`, skills, the texts under `resources/` or this repository's `.maestro/config.yaml`; report texts that are now wrong. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`; use new temporary directories. No global installs. Do not commit or push. Keep the code small. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a file, read the end). `npm run build`, then run `setup` and `doctor` from `dist/cli.js`, with `HOME` set to a new temporary directory, on a new temporary project, and again after setting an invalid `workflow.mode`.

## Expected output

At most 18 lines: files changed, each criterion pass or fail, test counts, any choice the criteria do not settle, texts now wrong, out-of-scope problems.
