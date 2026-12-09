## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

1. Add the hook `stop-logbook` (event `stop`), delivered by `setup` like `resources/hooks/guard-approval-gate.md`: its script only calls `maestro guard`, and the rule lives in `src/guards/`. When work on a ticket has not been recorded, it blocks the end of the turn once and asks for the ticket's `LOGBOOK.md` to be updated.
2. Fix `docs/findings/internal/FIND-INT-046-branch-guard-refuses-edits-during-a-rebase.md`: `guard-ticket-branch` allows file edits during a rebase when the repository is a linked worktree and the branch being rebased is a ticket branch.

## Acceptance criteria

1. `stop-logbook` acts only with `workflow.enabled`, on a ticket branch whose `<docs.root>/<ticket>/` exists. Otherwise, and outside git, it allows silently.
2. Work is unrecorded when either an uncommitted or untracked file (not ignored), other than `LOGBOOK.md`, is newer than `<docs.root>/<ticket>/LOGBOOK.md` (a deletion or rename counts too), or `LOGBOOK.md` has no uncommitted change and a commit of this branch made after the last one that touched it changed other files. A missing `LOGBOOK.md` with changes present is unrecorded.
3. A clean tree with the logbook up to date allows, and so does committing the code and the logbook together, or the logbook after the code.
4. It blocks at most once: with `stop_hook_active` true in the event it allows.
5. The message names the rule, the state found (the logbook and up to a few of the files) and what to do.
6. During a rebase, edits are allowed only in the case of task 2. Commits and every other detached HEAD behave as before; the other guards do not change.
7. As in the existing workflow guards: a missing or failing `maestro` allows with a warning. `setup` installs the hook in a temporary project, a second `setup` changes nothing, `doctor` covers it, and the hooks fallback block mentions it.
8. Tests feed synthetic events to the installed script against real git repositories and worktrees, including a real rebase stopped by a conflict; no mocks.
9. The rows of `docs/workflow/enforcement-matrix.md` that name `stop-logbook` or `guard-ticket-branch` say what is really guaranteed and what gets through.
10. New patch version; `npm run verify` exits 0.

## Context

`src/guards/ticket-state.ts` is the one reader of repository and ticket state; `src/guards/run.ts` holds the rules; `maestro guard` is in `src/cli.ts`. A `Stop` hook blocks with exit 2 and its stderr goes to the agent; `Stop` may fire again when a background agent reports. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not add, remove or rename config keys. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, what gets through, test counts, choices the briefing did not settle, out-of-scope problems.
