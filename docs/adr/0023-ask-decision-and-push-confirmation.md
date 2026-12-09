---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-09
---

# ADR 0023 — `ask` confirms where the permission mode allows it; a push asks in mode local

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

Some actions are neither always right nor always wrong: a destructive command,
or a push while the work is meant to stay on the machine. A hook can refuse, or
answer `ask` so that the person decides. Not every permission mode of Claude Code
can show that question.

## Options evaluated

- **Ask where the permission mode allows it, refuse elsewhere** — pros: the
  person decides in the usual modes, and a mode that skips prompts does not
  silently run the action / cons: the script has to read the mode from the event.
- **Always refuse** — pros: simple, no mode to read / cons: the person cannot
  confirm a wanted action and has to run it by hand.
- **Always prompt, in every mode** — pros: one behaviour / cons: in a mode that
  cannot show the question, nothing guarantees that anybody answers it.

## Decision

An `ask` is passed to Claude Code as a confirmation request in permission modes
`default`, `acceptEdits`, `auto` and `dontAsk` and is a refusal in
`bypassPermissions`, `plan` and a missing or unknown mode; with
`workflow.enabled`, a push asks in mode `local`, taken from the ticket's
`INDEX.md`, else from `workflow.mode`, else `local`.

## Consequences / trade-offs

- A push from a repository outside the project is also judged, by
  `workflow.mode`, so in mode `local` it asks too.
- With the workflow off, `guard-push` allows. `guard-destructive` asks whether
  the workflow is on or off.
- In `dontAsk` the script emits the same request, but, per the Claude Code
  documentation, that mode does not prompt and the call is denied. There the
  effect is a refusal, not a confirmation.
- The on-screen appearance of the prompt has not been observed by anyone yet.
  The tests check only the script's output and exit code.
- Accepted limit: software set up to answer prompts (a permission prompt tool,
  the Agent SDK `canUseTool` callback, a `PermissionRequest` hook, a mod) can
  approve without a person.
- Accepted limit: the current branch of the directory is judged, not the branch
  named in the command.
- Only `git push` read from the shell command is seen. Other ways of sending,
  such as `gh api` or a script that pushes, are not.
- `guard-push` depends on `maestro`; when the call fails, the push goes through
  with a warning ([ADR 0022](0022-workflow-guards-call-maestro-guard.md)).

## Validation criteria

- `tests/hooks-ask-decision.test.ts`: the modes that ask, the ones that refuse,
  that only the top-level `permission_mode` counts, and that a refusal wins.
- `tests/hooks-guard-push.test.ts`: where the mode comes from, the default, the
  workflow off, a push through another directory or repository.

## Contracts and payloads

An event, as `tests/hooks-guard-push.test.ts` sends it:

```json
{ "session_id": "s", "cwd": "<worktree>", "permission_mode": "default",
  "tool_name": "Bash", "tool_input": { "command": "git push" } }
```

The answer in an asking mode (exit 0, `src/hooks/claude-code.ts`):

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"<message>"}}
```

In any other mode: exit 2, the message on stderr, nothing on stdout.

The message of `guard-push` (`src/guards/run.ts`):

```text
guard-push: git push in mode local: a person has to confirm it.
Rule: with workflow.enabled, nothing is pushed in mode local without a person's confirmation.
Found: mode local, from <INDEX.md of the ticket, or workflow.mode in .maestro/config.yaml (local when not set)>.
Do: confirm only a push you want. Where no confirmation can be given, the push stays with the person to run.
```
