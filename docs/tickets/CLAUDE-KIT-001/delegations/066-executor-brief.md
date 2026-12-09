## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

The working tree holds an uncommitted rewrite of how `resources/hooks/guard-secrets.md` finds environment dumps. It no longer stops some dumps that the committed version (`git show HEAD:resources/hooks/guard-secrets.md`) stops. Close that gap, without bringing back the false positives the rewrite removed.

## Acceptance criteria

1. Where quoted text or a here-document body is handed to something that can start a process from it, the committed version's stricter check applies to it. At least: code for `python`, `node`, `ruby`, `perl`, `php` or `deno` (as an argument or a here-document) that contains a process call; an `awk` program that calls `system(` or pipes to or from a command; a `sed` program that uses the `e` command or flag; `rg --pre`.
2. Whatever the committed version stops among these is stopped again. Example shape: the code runs `ls; <dump> | sort`.
3. Still allowed: code or a program that only mentions the word and starts no process (a Python here-document that patches a file whose text has the word between two `|`; an `awk` or `grep` pattern with that shape; a here-document written to a file).
4. Everything the working-tree version stops today is still stopped. Its other checks are unchanged. `guard-destructive` is unchanged.
5. Where it cannot tell whether a process is started, it stops.
6. Prefer the smallest change; do not extend the parser beyond this.
7. Tests run the translated script with synthetic JSON events; the new stop cases fail before your change.
8. `docs/workflow/enforcement-matrix.md` says what still gets through. `npm run verify` exits 0.

## Context

The command arrives in `HOOK_COMMAND`, still JSON-escaped (see the `PREAMBLE` of `src/hooks/claude-code.ts`). The existing tests are `tests/hooks-guard-command-position.test.ts` with `tests/helpers-command-position.ts`. The version is already bumped for this uncommitted change (2.1.77); `scripts/check-version-checksum.mjs` says whether another `npm version patch --no-git-tag-version` is needed. The repository language is English (`en_US`).

The `guard-secrets` hook installed on this machine runs on your own shell commands. The human has decided: make every file change with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a Python or `sed` script, or a redirection into the repository. Use the shell only to read, to run `npm` and to run tests, and keep guarded words and patterns out of those commands.

## Constraints

Only this scope. Keep the uncommitted work; do not revert or stash it. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, what still gets through.
