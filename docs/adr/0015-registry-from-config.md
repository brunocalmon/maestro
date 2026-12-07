---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-08
---

# ADR 0015 — Agent registry projected from `.maestro/config.yaml` to `.claude/agents/`

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

Note: the three agents are the default set. A filled `maestro.subagents` list
replaces `executor` and `antagonist`
([ADR 0021](0021-subagent-list-replaces-defaults.md)). The registry described
below as not existing yet is now delivered ([spec](../workflow/spec.md), §5.11),
where the `Agent(...)` entry of the payload is quoted, as YAML requires.

## Context

Spec decision D15 ([spec](../workflow/spec.md), §9, §5.11). Model and tools per agent have to be
reproducible, with a checksum and detection of divergence (§9).

## Options evaluated

The sources record no alternative to this decision.

## Decision

`.maestro/config.yaml` declares the three agents and `setup` projects each one to
`.claude/agents/<name>.md`, recording its checksum.

## Consequences / trade-offs

- Gained: reproducible model and tools per agent (spec §9).
- A manual edit of a projected file is preserved: the new projection goes to
  quarantine and `doctor` warns (§5.11).
- Paid: nothing of this exists yet; today `.maestro/config.yaml` registers no
  `executor` or `antagonist`.
- Open: tool names, model aliases and frontmatter fields are to be verified
  against the installed Claude Code (§10, L11, L12).

## Validation criteria

- `setup` in an empty project creates the three files from the declaration
  (Phase 4 of building the kit).
- Running it again neither duplicates nor overwrites an edit (Phase 4).
- `doctor` reports divergence between the config, the checksum and the file
  (spec §5.11; Phase 7).

## Contracts and payloads

The declaration proposed by spec §5.11. The block does not exist in
`.maestro/config.yaml` yet, and its names are to be verified (L11).

```yaml
agents:
  maestro:
    description: Orchestrates the workflow, talks to the human, delegates and decides
    model: inherit
    tools: [Agent(executor, antagonist), AskUserQuestion, Read, Edit, Write, Bash, Grep, Glob]   # to be verified (L11)
    enabled: true
  executor:
    description: Implements the task of a briefing, only within the declared scope
    model: sonnet
    tools: [Read, Edit, Write, Bash, Grep, Glob]
    enabled: true
  antagonist:
    description: Validates the artifact against the briefing's criteria and returns the verdict
    model: sonnet
    tools: [Read, Grep, Glob, Bash]   # Bash: only commands that do not modify the repository; mechanism to be verified (L11)
    enabled: true
```

Output: `.claude/agents/<name>.md` for each agent, and its checksum in
`install.json`.
