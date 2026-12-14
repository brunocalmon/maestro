---
ticket: CLAUDE-KIT-002
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# 0037. A `session-start` hook gives `maestro context` to the maestro session

**Status:** ACCEPTED

Origin: the [RFC on the life cycle of config, agents, skills and docs](../rfcs/config-agents-skills-docs-lifecycle.md), section "Config that lives".

## Context

A report that someone has to remember to run does not keep the config current.
The maestro runs as the main agent, started with `claude --agent maestro`
([ADR 0016](0016-maestro-main-agent-flag.md)), and ordinary sessions in the same
repository must stay as they are.

**Assumption, not verified live:** the `SessionStart` event carries `agent_type`
with the agent's name in a session started with `--agent`. It comes from the
Claude Code hooks reference; no real session was observed. If the field is absent
or has another value, the hook stays silent: the failure is a missing report, not
a broken session.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| Hook that adds the report only for `agent_type` `maestro` | Ordinary sessions are not affected | Depends on the field being in the event |
| Hook that adds the report to every session | No dependency on `agent_type` | Puts maestro text into sessions that did not ask for it |
| An instruction in the maestro definition to run the command | No hook | Depends on the agent obeying; costs a tool call in every session |

## Decision

A hook on `session-start` runs `maestro context` and adds its output to the
session context only when the event's `agent_type` is `maestro`; it never writes,
never blocks, and stays silent when there is no `maestro` binary.

## Consequences / trade-offs

- **Gained:** the maestro starts knowing the drift of the config.
- **Paid:** the hook wrapper (`src/hooks/claude-code.ts`) turns line breaks into
  spaces, so the report reaches the session as one line; each drift starts with
  `config drift:` to stay readable. A failing or older `maestro` without the
  `context` command is silent too. A project gets the hook on its next
  `maestro setup`. The hook does not depend on `workflow.enabled`.
- **Not verified:** no real `claude --agent maestro` session was observed with the
  hook; the tests give the script the event of the reference.

## Validation criteria

Tests that run the translated script with a real event on standard input:

- `agent_type` `maestro` and a drift: standard output is the JSON below;
- no `agent_type`, or another one: no output;
- `agent_type` `maestro` and no drift: no output;
- `agent_type` `maestro` and no `maestro` on `PATH` nor recorded: no output;
- every case exits 0 and leaves the folder as it was;
- `setup` adds one `SessionStart` entry for the hook.

Verified by hand once, before the ADR is accepted or as a recorded limit: a real
`claude --agent maestro` session shows the report.

## Contracts and payloads

### Hook

`resources/hooks/maestro-context-session.md`: `event: session-start`,
`blocking: false`, script kind, no matcher (every `source` of the event). It reads
`agent_type` with the wrapper's `_hook_str`, takes the binary from
`MAESTRO_BIN_maestro` when that file exists, else from `PATH`, runs it with `node`
when it is a `.js` file, runs `maestro context` in `PROJECT_DIR`, discards its
standard error, and sets `context` to its output only when it exits 0.

### Input (standard input)

The shape assumed from the reference; only `agent_type` is read:

```json
{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}
```

### Output (standard output, exit 0)

With a drift:

```json
{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"config drift: project.package_manager is empty; detected \"npm\" (package-lock.json) fix: run maestro config sync"}}
```

Otherwise: nothing.

### Persisted state

None at run time. `setup` writes `.maestro/hooks/maestro-context-session.sh` and
its `SessionStart` entry in `.claude/settings.json`, as for every script hook.
