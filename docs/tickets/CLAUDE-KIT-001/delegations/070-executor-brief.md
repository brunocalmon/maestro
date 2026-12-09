## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Add a short runbook in `resources/how-to/` on moving a running Claude Code session to another directory (for example, a ticket's new worktree), so that the project's hooks, skills and settings there apply. This addresses `docs/findings/internal/FIND-INT-054-session-directory-change-undocumented.md`.

## Acceptance criteria

1. Every statement about Claude Code behaviour is supported by its documentation at https://code.claude.com/docs/en/ and you give me the URL for each in your reply. The claim in the finding is unverified: confirm it from the documentation first.
2. It says what a shell `cd` changes and does not change, which command or tool moves the session, and the safe alternative of starting a new session in that directory.
3. If the documentation does not support the finding, or names no way to move a session, write nothing and report that.
4. It follows the shape and tone of the existing files in `resources/how-to/`, in English (`en_US`), at most 40 lines.
5. Tests that list the delivered files are updated if needed. New patch version; `npm run verify` exits 0.

## Context

`maestro setup` copies `resources/how-to/` into a project's `how-to/`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `resources/`.

## Constraints

Only this scope. Make file changes with the file edit tool (Edit or Write). Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 12 lines: files changed, the URL and quoted sentence behind each behaviour statement, test counts.
