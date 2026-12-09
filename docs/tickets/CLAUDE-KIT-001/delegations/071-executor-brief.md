## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Correct the uncommitted runbook `resources/how-to/session-directory.md`.

## Acceptance criteria

1. Starting a new session in the target directory is presented first, as the recommended way. `/cd` is the second way.
2. It says `/cd` applies the new directory's settings, hooks and skills only from Claude Code 2.1.246.
3. It says that, according to the documentation, after `/cd` hooks still receive `CLAUDE_PROJECT_DIR` of the directory where the session started. Maestro's hooks are called through that variable, so they keep running the scripts and configuration of the start directory; if it has no maestro kit, the new directory's maestro hooks do not run.
4. The statement about a shell `cd` is worded as what the documentation shows: it names `/cd` as the way to move a session, and does not say a shell `cd` does.
5. At most 40 lines, same shape and tone as now. `npm run verify` exits 0.

## Context

Documentation: https://code.claude.com/docs/en/permissions (section on moving the session to another directory) and https://code.claude.com/docs/en/settings. Check criteria 2 and 3 against the page text and quote it in your reply; if the pages do not say it, report that and leave that point out. The hook command is built in `src/hooks/claude-code.ts`. `scripts/check-version-checksum.mjs` says whether another `npm version patch --no-git-tag-version` is needed.

## Constraints

Only this file, plus version files if the check requires it. Make file changes with the file edit tool (Edit or Write). Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not commit or push. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 8 lines: files changed, the quoted sentences for criteria 2 and 3, test counts.
