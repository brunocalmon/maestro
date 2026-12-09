## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix `docs/findings/internal/FIND-INT-057-ask-decision-is-a-refusal.md`: a hook that sets `decision=ask` must make Claude Code ask the person to confirm, instead of refusing.

## Acceptance criteria

1. `ask` with `permission_mode` equal to `default`, `acceptEdits`, `auto` or `dontAsk`: exit 0 and, on stdout, valid JSON with `hookSpecificOutput.hookEventName: "PreToolUse"`, `permissionDecision: "ask"` and the hook's message as `permissionDecisionReason`.
2. `ask` with any other mode (`plan`, `bypassPermissions`, unknown, missing, unreadable), or on an event that has no such decision: refuse as today (message on stderr, exit 2).
3. The mode is read from the top-level field of the event only. Text inside the command or other tool input cannot set or change it.
4. The JSON stays valid for any message and any command.
5. `deny` is unchanged. Where one call (a batch, several matches) earns both `deny` and `ask`, the result is `deny`.
6. No hook that refuses today starts allowing a command unasked.
7. Messages of the hooks that use `ask` read correctly both as a prompt and as a refusal.
8. Tests run the translated scripts with synthetic JSON events and fail before the fix.
9. `docs/workflow/enforcement-matrix.md` states the behaviour per mode and these limits: the on-screen prompt is not yet observed; a permission host, a `PermissionRequest` hook or a mod can approve without a person; a hook that crashes or times out lets the call through. New patch version; `npm run verify` exits 0.

## Context

Decisions are emitted by the `POSTAMBLE` of `src/hooks/claude-code.ts`; the `PREAMBLE` there reads the event. The hooks are in `resources/hooks/`. Claude Code documents the decision format at https://code.claude.com/docs/en/hooks#pretooluse-decision-control. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

The hooks installed on this machine run on your own shell commands. Make every file change with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a script or a redirection into the repository, and keep guarded words and patterns out of your shell commands.

## Constraints

Only this scope; no rule about pushing is part of it. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, limits, out-of-scope problems.
