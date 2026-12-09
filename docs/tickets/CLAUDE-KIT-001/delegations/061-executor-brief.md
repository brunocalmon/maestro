## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix `docs/findings/internal/FIND-INT-050-guard-destructive-misses-a-second-line.md` in `resources/hooks/guard-destructive.md`.

## Acceptance criteria

1. Every command the guard stops on a first line is also stopped on any later line of a multi-line command, with or without indentation, and inside a batch (`commands[]`).
2. Text that is not a command stays allowed: a line break inside a quoted argument (a commit message, for example) or inside the body of a here-document that feeds a file or another program that is not a shell does not start a command.
3. A literal backslash followed by `n` in a command is not read as a line break.
4. Single-line commands are stopped and allowed exactly as before.
5. Tests run the translated script with synthetic JSON events, failing before the fix.
6. `docs/workflow/enforcement-matrix.md` says what still gets through if it describes this. New patch version; `npm run verify` exits 0.

## Context

The command reaches the script in `HOOK_COMMAND`, still JSON-escaped (see the `PREAMBLE` of `src/hooks/claude-code.ts`); a batch gives one command per line. `resources/hooks/guard-secrets.md` already splits a command as a shell would, with `awk`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it. Put test cases that quote guarded commands directly in test files with the file edit tool.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, out-of-scope problems.
