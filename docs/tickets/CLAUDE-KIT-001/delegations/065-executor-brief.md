## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix two findings: `docs/findings/internal/FIND-INT-055-*.md` (`guard-secrets` refuses quoted text read as an environment dump) and `docs/findings/internal/FIND-INT-056-*.md` (`guard-destructive` misses a prefixed destructive command).

## Acceptance criteria

1. `guard-secrets`: text that a shell would not run as a command (inside a quoted argument, or the body of a here-document no shell reads) is not read as an environment dump. This includes a pattern with the word between two `|`.
2. `guard-secrets`: every environment dump it stops today when a shell would run it is still stopped, including inside `$( )`, backticks, `bash -c`, `eval`, after a pipe or separator, on a later line, in a batch (`commands[]`) and in a here-document a shell reads. Where it cannot tell, it stops.
3. `guard-secrets`: its other checks are unchanged.
4. `guard-destructive`: a command it stops is also stopped after a shell keyword (`then`, `do`, `else`, `{`, `!` and the like), after a wrapper such as `sudo`, `env`, `command`, `nohup`, `time` or `timeout` with their options, and after `VAR=value` assignments, alone or combined.
5. `guard-destructive`: quoted mentions and ordinary arguments stay allowed (`echo sudo …`, a commit message).
6. In both scripts, if `awk` fails, the command is judged as it arrived instead of as empty.
7. Tests run the translated scripts with synthetic JSON events and fail before the fix.
8. `docs/workflow/enforcement-matrix.md` says what still gets through. New patch version; `npm run verify` exits 0.
9. Two cosmetic repairs: the missing space in the `shell-commits.js` import of `src/guards/run.ts`, and the stale test title "lists the seven hooks" in `tests/mcp-tool-install.test.ts`.

## Context

Both scripts are in `resources/hooks/`. The command arrives in `HOOK_COMMAND`, still JSON-escaped (see the `PREAMBLE` of `src/hooks/claude-code.ts`); a batch gives one command per line. Both scripts already split commands with `awk`; `guard-destructive` has a function that recognises wrappers and keywords. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

The installed `guard-secrets` hook runs on your own shell commands and has this very false positive. Earlier attempts were refused because they edited files through the shell. The human has decided: make every file change, edits to scripts and documents included, with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a Python or `sed` script, or a redirection. Use the shell only to read, to run `npm` and to run tests, and keep guarded words and patterns out of those commands.

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 18 lines: files changed, each criterion pass or fail, test counts, what still gets through, out-of-scope problems.
