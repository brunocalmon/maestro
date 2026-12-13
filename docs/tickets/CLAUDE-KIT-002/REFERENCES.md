# References

## PRDs and RFCs

| Document | Link | What it settles |
|---|---|---|
| RFC: living config, agents, skills and docs | [RFC](../../rfcs/config-agents-skills-docs-lifecycle.md) | Section "Config that lives" is the origin of the three ADRs; status `open` |
| FIND-INT-070 | [Finding](../../findings/internal/FIND-INT-070-config-yaml-is-static.md) | The problem |
| ADR 0016 | [ADR](../../adr/0016-maestro-main-agent-flag.md) | The maestro starts with `claude --agent maestro` |
| ADR 0022 | [ADR](../../adr/0022-workflow-guards-call-maestro-guard.md) | A hook script calls the `maestro` binary |

No PRD: this ticket is not a new task.

Code read:

| Path | What it gave |
|---|---|
| `src/config/schema.ts`, `src/config/write.ts`, `src/config/yaml.ts`, `src/config/workflow.ts` | The config model, how it is read and written |
| `src/cli.ts` | The commands and how output is written |
| `src/hooks/claude-code.ts`, `src/hooks/source.ts`, `src/hooks/resolve.ts` | The hook wrapper and its `context` output |
| `resources/hooks/skills-project-session.md`, `resources/hooks/record-fresh-session.md` | The hook format |
| `.maestro/config.yaml`, `package.json`, `tsconfig.json` | The evidence in this repository |

Not read: the Claude Code hooks reference. The `agent_type` field of
`SessionStart` is taken from the briefing and was not verified live.

## Related tickets

| Ticket | Relation | Link |
|---|---|---|
| CLAUDE-KIT-001 | Sequence: its design rounds produced the RFC and the finding | [Ticket](../CLAUDE-KIT-001/INDEX.md) |

## Runbooks

| Runbook | When to use it |
|---|---|
| [`how-to/local.md`](../../../how-to/local.md) | To build and test on the host |
| [`how-to/docker.md`](../../../how-to/docker.md) | To build and test in a container |
