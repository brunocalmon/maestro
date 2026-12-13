# Maestro (`@brunocalmon/maestro`)

Maestro is a command-line tool that drives Claude Code through a small,
explicit workflow. The target is a Claude Code–only product with three agents:

- **maestro**: the main agent. The only one that talks to the human, keeps memory,
  plans, and decides.
- **executor**: implements a briefed task in a clean session, with no memory.
- **antagonist**: reviews the result adversarially, read-only, in a clean session.

Package: `@brunocalmon/maestro` | CLI binary: `maestro` | MCP binary: `maestro-mcp`

## Status

The repository is in transition to the Claude-only kit. The work is tracked as
ticket **CLAUDE-KIT-001** in the Wiki:
[docs/tickets/CLAUDE-KIT-001/INDEX.md](docs/tickets/CLAUDE-KIT-001/INDEX.md).

The commands and modules of the previous multi-agent design have been removed.
The kit is delivered in part: what is enforced and what is not is in the
[enforcement matrix](docs/workflow/enforcement-matrix.md).

## Documentation

- [Operating guide](docs/workflow/operating-guide.md): install, set up a project, run a ticket from
  start to close, and how the maestro delegates.
- [docs/tickets/CLAUDE-KIT-001/](docs/tickets/CLAUDE-KIT-001/INDEX.md): the ticket Wiki. Overview,
  methodology, requirements, findings, decisions (ADRs) and the log.
- [docs/agents/](docs/agents/): how the repository's agent skills use the issue
  tracker, triage labels and the domain docs.
- [AGENTS.md](AGENTS.md): the rules router read by agents. Points to the
  `maestro-extension-creator` skill for local extensions.

## Private status

This package is private (`"private": true` in `package.json`). It is not
published.
