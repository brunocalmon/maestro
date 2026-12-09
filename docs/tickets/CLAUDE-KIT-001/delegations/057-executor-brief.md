## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix `docs/findings/internal/FIND-INT-043-commands-list-cut-at-first-bracket.md`: the `PREAMBLE` of `src/hooks/claude-code.ts` cuts a `commands[]` list at the first `]`, so the commands after it reach none of the guards that read `HOOK_COMMAND`.

## Acceptance criteria

1. Every string of `commands[]` reaches `HOOK_COMMAND`, whatever it holds: `]`, `[`, quotes, escaped quotes, backslashes, commas, `\n`.
2. A `]` or the text `"commands"` inside a command, or a field after the list, neither shortens the result nor adds text from outside the list.
3. `command` and `code` behave as before, and each existing shell guard denies and allows the same single commands as before.
4. The extraction needs no tool the current preamble does not already rely on, works with POSIX `sed`/`awk` as found on Linux and macOS, and stays fast on a list of 100 kB.
5. Tests run the translated script with synthetic JSON events, failing before the fix.
6. New patch version; `npm run verify` exits 0.

## Context

The existing guards are in `resources/hooks/`; their tests are `tests/hooks-*.test.ts`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it. Put test cases that quote guarded commands directly in test files with the file edit tool.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, out-of-scope problems.
