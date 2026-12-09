## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix `docs/findings/internal/FIND-INT-052-push-not-stopped-in-local-mode.md`: in `local` mode, every `git push` asks the person to confirm it.

## Acceptance criteria

1. Applies only with `workflow.enabled`. Otherwise nothing changes.
2. The mode is: on a ticket branch, the `mode` in that ticket's `INDEX.md`; on any other branch (the default branch included), or when the ticket's mode cannot be read, `workflow.mode`; when that is not set, `local`.
3. In `local` mode a `git push` gets `decision=ask`; in `full` mode it passes this check. `--dry-run` pushes nothing and passes.
4. A push is found where the existing guards would find a commit or a `gh pr` call: after separators, wrappers, keywords and assignments, with `git` global options such as `-C`, in a batch (`commands[]`). A quoted mention (a commit message, `echo`) is not a push.
5. A push through another repository directory is judged by the branch of that directory, as far as the existing parsing resolves it.
6. The message says it is a push in `local` mode, where the mode came from, and that a person has to confirm it. It reads correctly as a prompt and as a refusal.
7. An existing `deny` from any rule is not weakened. A missing or failing `maestro` behaves as in the other workflow guards.
8. The hook is delivered wherever the other workflow guards are (setup, listings, fallback text, tests that list the hooks).
9. Tests run the translated script with synthetic JSON events and fail before the change.
10. `docs/workflow/enforcement-matrix.md` states the rule and what gets through (including that the checked branch is the current one, not the one named in the command). New patch version; `npm run verify` exits 0.

## Context

The workflow guards are `resources/hooks/<name>.md` scripts that call `maestro guard <name> <project-dir>` with `$HOOK_INPUT`; the rules are in `src/guards/` (`run.ts`, `ticket-state.ts`, `shell-commits.ts`). `guard-pr-draft` is the closest example. A hook sets `decision=ask` and `src/hooks/claude-code.ts` turns it into a confirmation prompt or, in some permission modes, a refusal. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

The hooks installed on this machine run on your own shell commands. Make every file change with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a script or a redirection into the repository, and keep guarded words and patterns out of your shell commands.

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, what still gets through, out-of-scope problems.
