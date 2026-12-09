## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Check the documents and delivered texts changed by `git diff 21c42c5..HEAD --name-only` (Markdown files only, leaving out `docs/tickets/CLAUDE-KIT-001/`) for two things:

1. Relative links and anchors that do not resolve.
2. Notes saying that something does not exist yet, or comes in "Phase 5", when it now exists: the `workflow` config block and the `maestro.subagents` override.

Also search `docs/`, `resources/` and `README.md` (again leaving out `docs/tickets/CLAUDE-KIT-001/`) for item 2.

## Acceptance criteria

1. Every broken link or anchor and every stale note is fixed with the smallest edit, or reported if the right text is not obvious.
2. If anything under `resources/` or `src/` changes: new patch version with `npm version patch --no-git-tag-version`.
3. `npm run verify` exits 0.

## Context

The repository language is English (`en_US`).

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor`. No global installs. Do not commit or push. If a hook or a permission blocks an action, do not work around it: report it.

## Verification

How you checked the links (the command), and `npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files checked (count), what was broken or stale and what you changed, the `verify` result.
