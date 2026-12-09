## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix `docs/findings/internal/FIND-INT-047-a-list-of-command-objects-keeps-only-the-last.md` and `docs/findings/internal/FIND-INT-048-a-heredoc-in-a-batch-hides-the-later-commands.md`. Both are about how the `PREAMBLE` of `src/hooks/claude-code.ts` fills `HOOK_COMMAND` from a `commands[]` list.

## Acceptance criteria

1. In a list of objects (`{label, command}`), the `command` of every object reaches `HOOK_COMMAND`, in order; a `label` or any other field does not. Lists of strings keep working.
2. A `label` that holds the text `command`, quotes, brackets or braces neither hides nor adds a command.
3. A here-document in one command of a batch does not hide the commands after it from `guard-secrets`.
4. Every existing guard in `resources/hooks/` denies and allows the same single commands as before, and judges each command of a batch as it would judge it alone, for both list shapes.
5. The top-level `command` and `code` fields behave as before. The extraction stays fast on a list of 100 kB and needs no tool the preamble does not already call.
6. Tests run the translated script with synthetic JSON events, failing before the fix.
7. `docs/workflow/enforcement-matrix.md` is adjusted if it says otherwise. New patch version; `npm run verify` exits 0.

## Context

The guards that read `HOOK_COMMAND` are in `resources/hooks/`; some use line-based `grep`, and the commands reach them still JSON-escaped. Their tests are `tests/hooks-*.test.ts`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it. Put test cases that quote guarded commands directly in test files with the file edit tool.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, out-of-scope problems.
