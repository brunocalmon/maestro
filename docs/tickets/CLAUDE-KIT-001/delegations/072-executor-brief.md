## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Add a workflow guard, `guard-delegation-plan`, that refuses a delegation made before the ticket has an approved orchestration plan (requirement RF-28; `docs/findings/internal/FIND-INT-053-approved-plan-hook-feasibility-unverified.md`).

## Acceptance criteria

1. It refuses the `Agent` tool call only when all hold: `workflow.enabled`; the session is on a ticket branch; the agent type is a workflow subagent (`executor` and `antagonist`, or, when the project config lists a non-empty `maestro.subagents`, those); and the ticket's `AUDIT.md` shows no approved plan.
2. An approved plan is: a `## Orchestration plan` section holding at least one filled table row (not the header, separator or a `<...>` placeholder row) and a `**Decision:**` line whose value starts with "approved" (any letter case). The unfilled template (`resources/templates/AUDIT.md`) is not approved, and neither is "not approved". A missing or unreadable `AUDIT.md` is not approved.
3. Every other call passes: other agent types, other branches, workflow off.
4. The refusal names the file, what was found, and what to do (present the plan to the person, record their decision).
5. It follows the other workflow guards for a missing or failing `maestro`, rebases and linked worktrees, and is delivered wherever they are (setup, listings, fallback text, tests that list the hooks). `guard-fresh-session`, which also acts on `Agent`, keeps working.
6. The model is not checked.
7. Tests run the translated script with synthetic JSON events and fail before the change.
8. `docs/workflow/enforcement-matrix.md` (row RF-28) says it is a hook, what it checks and what gets through. `docs/workflow/spec.md` no longer calls the blocking hook unverified. New patch version; `npm run verify` exits 0.

## Context

The workflow guards are `resources/hooks/<name>.md` scripts that call `maestro guard <name> <project-dir>` with `$HOOK_INPUT`; the rules are in `src/guards/`. `guard-approval-gate` and `guard-fresh-session` are the closest examples. The `Agent` tool input carries `subagent_type`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

The hooks installed on this machine run on your own shell commands. Make every file change with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a script or a redirection into the repository. Write logs only to a directory made with `mktemp -d`.

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, what still gets through, out-of-scope problems.
