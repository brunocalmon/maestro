## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Add the hook `guard-pr-draft`, delivered by `setup` like `resources/hooks/guard-approval-gate.md`: its script only calls `maestro guard`, and the rule lives in `src/guards/`. It denies `gh pr create` without `--draft` (or `-d`), and `gh pr ready` until the ticket may leave draft.

A ticket may leave draft when the `status` of `<docs.root>/<ticket>/INDEX.md` is `VERIFYING` or `DONE`, and:

- in `mode: full`, the last `## Round N — verification` section of the ticket's `AUDIT.md` ends in `VERDICT: APPROVED`; or, only when the antagonist is optional (`workflow.antagonist.mandatory: false`), the table under `## Skips and overrides` has a row whose "Skip or override" cell starts with `skip verification` or `override verification` and whose reason is filled;
- in `mode: local`, the last `## Delivery checklist` section of the ticket's `LOGBOOK.md` has at least one item and every item is `- [x] <criterion> — <evidence>`, with both parts filled. `AUDIT.md` is not read.

State these formats where an agent writing those files will see them: `resources/templates/AUDIT.md`, `resources/skills/ticket-verify/SKILL.md` and `docs/workflow/spec.md`, where it also closes the open item L13 of §10.

## Acceptance criteria

1. It acts only with `workflow.enabled`, on a ticket branch whose ticket folder exists. Otherwise, outside git, or with the config absent or unreadable, it allows silently. A missing or unreadable `INDEX.md`, status or required file denies `gh pr ready`.
2. The repository judged is the one the command runs in (`cd <dir> && gh ...`). `gh pr ready --undo`, `gh pr view`, other `gh` commands and a quoted mention are allowed. A `<placeholder>` of a template never counts as filled or approved.
3. Commands are read from `command`, `code` and `commands[]` (strings or objects with `command`), from the same tools as the other shell guards. Reuse the command parsing of `src/guards/shell-commits.ts`; do not write a second parser.
4. Each denial names the rule, the state found (file and value) and what to do.
5. A missing or failing `maestro` allows with a warning. `setup` installs the hook in a temporary project, a second `setup` changes nothing, `doctor` covers it, and the hooks fallback block mentions it.
6. Tests feed synthetic events to the installed script against real git repositories and worktrees, covering every deny and allow above; no mocks.
7. The rows of `docs/workflow/enforcement-matrix.md` for this hook say what is really guaranteed and what gets through.
8. New patch version; `npm run verify` exits 0.

## Context

`src/guards/ticket-state.ts` is the one reader of repository and ticket state; `src/guards/run.ts` holds the rules; `maestro guard` is in `src/cli.ts`; the settings come from `readWorkflow` (`src/config/workflow.ts`). `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. Tests pin some template and skill texts. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not add, remove or rename config keys. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, what gets through, test counts, choices the briefing did not settle, out-of-scope problems.
