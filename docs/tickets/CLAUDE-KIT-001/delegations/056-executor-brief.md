## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Add two blocking hooks, `guard-ticket-branch` and `guard-approval-gate`, delivered by `setup` like the existing ones. Each is a file `resources/hooks/<name>.md` in the existing format, whose shell script only calls `maestro`; the rules live in TypeScript and read the settings with `readWorkflow` (`src/config/workflow.ts`).

- `guard-ticket-branch` acts when `workflow.enabled` is true, with or without a ticket folder. It denies file edits inside a repository, and `git commit`, when that repository is on its default branch, or is not a linked worktree on a branch named `ticket.branch_prefix` followed by something matching `ticket.pattern`.
- `guard-approval-gate` acts when `workflow.enabled` is true, the branch is a ticket branch and `<docs.root>/<ticket>/` exists. It denies file edits outside `<docs.root>/` and `how-to/` unless the `status` in the front matter of that folder's `INDEX.md` is `APPROVED`, `IMPLEMENTING`, `VERIFYING` or `DONE`. `DRAFT`, `ANALYSIS`, `BLOCKED`, a missing file or an unknown value all deny.

## Acceptance criteria

1. With the workflow off, with the config absent or unreadable, or outside a git repository, both hooks allow silently. `guard-approval-gate` also allows silently with no ticket folder.
2. The repository judged is the one that holds the edited file, or the one the commit runs in (`git -C <dir> commit`, `cd <dir> && git commit`), not just the session's directory. Edits to files outside that project and its worktrees (temporary files, files under `HOME`) are allowed, and so is `git worktree add`.
3. Edit, Write, MultiEdit and NotebookEdit are covered; shell commits are read from `command`, `code` and `commands[]`, from the same tools as the existing shell guards. A command that only mentions `git commit` in a quoted text is allowed. Paths with `..` or symlinks do not get around the allowed folders.
4. Each denial names the rule, the state found (file and value) and what to do.
5. The script finds `maestro` at the path recorded at setup, else on `PATH`; if neither exists, or the call itself fails, the action is allowed with a warning on stderr. A denial exits 2.
6. `setup` installs both in a temporary project (script, settings entry, checksum, record), a second `setup` changes nothing, and `doctor` covers them like the others, including the hooks fallback block where it applies.
7. Tests feed synthetic JSON events to the installed script, against real git repositories and worktrees in temporary directories, no mocks; they cover every deny and every allow above.
8. The rows of `docs/workflow/enforcement-matrix.md` for these two hooks say what is really guaranteed and what gets through (shell writes that are not commits, for example).
9. New patch version; `npm run verify` exits 0.

## Context

`src/hooks/source.ts` reads a hook file; `src/hooks/claude-code.ts` wraps the script and sets `HOOK_FILE`, `HOOK_COMMAND`, `PROJECT_DIR` and `MAESTRO_BIN_<name>`; `src/hooks/resolve.ts` and `shim.ts` handle recorded binary paths; CLI commands are in `src/cli.ts`. Claude Code 2.1.337 sends an absolute `tool_input.file_path` for Write and Edit; the NotebookEdit field is unverified, check the documentation. A `PreToolUse` hook that exits with a code other than 2, or times out, does not block. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`). A later task adds two more hooks that need the same ticket state, so keep that reading in one place.

## Constraints

Only this scope. Do not add, remove or rename config keys. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it: report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 25 lines: files changed, each criterion pass or fail, what gets through, test counts, choices the briefing did not settle, out-of-scope problems.
