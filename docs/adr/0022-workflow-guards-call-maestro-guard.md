---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-09
---

# ADR 0022 — Each workflow guard is a hook script that calls `maestro guard`

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

The workflow guards have to read the project's `workflow` configuration, the
front matter of the ticket's `INDEX.md`, sections of `AUDIT.md` and
`LOGBOOK.md`, the git state and the shell command being run. `setup` and
`doctor` already read the same configuration. A hook is a shell script that
Claude Code runs with the event as JSON on stdin.

## Options evaluated

- **A small hook script that calls `maestro guard <name>`** — pros: the rules
  are TypeScript, tested like the rest of the CLI; the configuration has one
  reader (`readWorkflow`, `src/config/workflow.ts`), shared with `setup` and
  `doctor` / cons: the guard depends on `maestro` and `node` being runnable when
  the hook fires.
- **Everything in shell** — pros: no dependency on the installed CLI / cons:
  parsing YAML and front matter in shell is fragile, and the shell and the CLI
  could read the same file differently.

## Decision

Each workflow guard is a small hook script that hands its event to
`maestro guard <name>`, and when `maestro` is missing or the call fails the
action goes through with a warning.

## Consequences / trade-offs

- One place holds the rules (`src/guards/`) and one reader holds the
  configuration.
- A broken installation does not stop all work, and for the same reason it
  switches the guards off. The warning on stderr is the only sign at that moment.
- A hook that crashes or times out also lets the call through.
- The script uses the `maestro` path recorded at `setup` time, else the one on
  `PATH`. An older `maestro` that does not know the guard exits non-zero, so the
  action goes through.
- This covers the guards that need the workflow's state. `guard-secrets`,
  `guard-destructive` and `protect-authorship` are shell only and do not call
  `maestro`.

## Validation criteria

- `tests/hooks-guard-delivery.test.ts` and
  `tests/hooks-guard-fresh-session.test.ts`: with `maestro` not found, or a call
  that exits non-zero, the script allows and prints its warning.
- `tests/config-workflow.test.ts`: the configuration reader and what `setup` and
  `doctor` report from it.

## Contracts and payloads

The command is `maestro guard <name> <project dir>`, with the hook event on
stdin. `<name>` is one of `ticket-branch`, `approval-gate`, `pr-draft`, `push`,
`stop-logbook`, `fresh-session`, `delegation-plan`.

An event, as the tests send it:

```json
{ "session_id": "s", "cwd": "<worktree>", "tool_name": "Agent",
  "tool_input": { "subagent_type": "executor", "prompt": "brief" } }
```

The answer is exit 0 with empty output to allow, or one of
`maestro-deny: <message>` and, for `push` only, `maestro-ask: <message>`. A
wrong name or a missing project directory exits 2.

The warnings of the script (`resources/hooks/`):

```text
guard-push: maestro was not found at the recorded path or on PATH; the action is allowed unchecked.
guard-push: the call to maestro failed (exit <status>); the action is allowed unchecked.
```
