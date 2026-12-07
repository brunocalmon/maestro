---
ticket: CLAUDE-KIT-001
mode: full
status: PROPOSED
updated: 2026-12-08
---

# ADR 0021 — A filled `maestro.subagents` list replaces the default subagents

## Status

PROPOSED. Moves to `ACCEPTED` only when the human accepts it at the phase gate.

## Context

`.maestro/config.yaml` declares the default subagents in the `agents` block
([ADR 0015](0015-registry-from-config.md)) and has a `maestro.subagents` list for
the project's own ones. The project had to know what a filled list does to the
defaults, and the list depends on whether the Antagonist is mandatory
([ADR 0019](0019-antagonist-mandatory-by-default.md)).

## Options evaluated

- **Merge the list with the defaults.** Gain: a project declares only what it
  adds. Cost: which subagents exist is not readable from the list alone.
- **The list replaces the defaults entirely** (chosen: the human's decision).
  Gain: a filled list is the whole set of subagents. Cost: changing one of them
  means listing all of them.

## Decision

A non-empty `maestro.subagents` list replaces `agents.executor` and
`agents.antagonist` with no merge, and an empty one keeps those defaults.

## Consequences / trade-offs

- A non-empty list means only the listed subagents, each in the role `executor`
  or `antagonist`.
- A list needs at least one executor, and at least one antagonist unless
  `workflow.antagonist.mandatory` (default `true`) is `false`.
- Subagent names are the project's own, so the delivered texts name roles, and
  the maestro's definition maps each role to its names.
- With an optional Antagonist and none listed, the human approval closes the
  gate and the skip is recorded in `AUDIT.md`.
- The list is all or nothing: with one invalid entry, no agent file is written.
- Files already projected for names that left the set are kept; `doctor` warns.
- No compatibility with older config shapes is kept: removed fields are not read
  and not warned about.
- Of the `workflow` settings, only `antagonist.mandatory` changes what the code
  does; the others are applied by the skills' text or by nothing yet
  ([spec](../workflow/spec.md), §5.12).

## Validation criteria

- With a list, `setup` projects the maestro and the listed names only
  (`tests/setup-subagents.test.ts`).
- With no antagonist listed and `mandatory: false`, the maestro's definition says
  there is none; with `mandatory: true`, the list is refused (same file).
- A list is refused, and no agent file written, for a name longer than 64
  characters, `executor` or `antagonist` used for the other role, a `skills` item
  that is not a text, an antagonist with a forbidden tool, or a referenced file
  that is an environment file or resolves outside the project
  (`tests/config-hardening.test.ts`, `tests/setup-subagents.test.ts`).
- With an empty list, a disabled antagonist and `mandatory: false`, the maestro's
  `Agent(...)` tool does not allow `antagonist` and its definition says there is
  none (`tests/config-hardening.test.ts`).
- The `workflow` block takes its defaults and reports invalid values
  (`tests/config-workflow.test.ts`).

## Contracts and payloads

Input, in `.maestro/config.yaml` (the rest of the file omitted; rules in the
[spec](../workflow/spec.md), §5.11 and §5.12):

```yaml
maestro:
  subagents:
    - role: executor
      identity:
        name: { value: backend-dev, mode: suggested }
      cognition:
        model: { value: haiku, mode: suggested }
workflow:
  enabled: false
  antagonist:
    mandatory: false
```

Persisted state: `.claude/agents/maestro.md` and `.claude/agents/backend-dev.md`.
No `executor.md` or `antagonist.md` is written. The `agents` key of the install
record, `.maestro/install.json`, as written by that run (the checksums follow the
delivered texts):

```json
"agents": [
  {
    "name": "maestro",
    "path": ".claude/agents/maestro.md",
    "checksum": "7034ff4686ec14e2518b281fef0c44936165fde33d33e799be1bd259fd2611af"
  },
  {
    "name": "backend-dev",
    "path": ".claude/agents/backend-dev.md",
    "checksum": "5e68976cae1bc2ac6522ab913950a5df428b5f1a19a505c287fac08e54fa2cd7"
  }
]
```

Frontmatter of the maestro, with the default `agents.maestro`:

```yaml
name: maestro
description: Orchestrates the workflow, talks to the human, delegates and decides
tools: Agent(backend-dev), AskUserQuestion, Read, Edit, Write, Bash, Grep, Glob, Skill
model: inherit
```

Its body ends with:

```markdown
## Subagents

The subagents below replace `executor` and `antagonist`: where these instructions name the executor, delegate to one listed for that role.

- executor role: `backend-dev`

There is no antagonist: delegate none. Where these instructions call for one, the human's approval alone closes the gate; record the skip, with its reason, under "Skips and overrides" in `AUDIT.md`.
```

Frontmatter of the subagent:

```yaml
name: backend-dev
description: Implements the task of a briefing, only within the declared scope
tools: Read, Edit, Write, Bash, Grep, Glob
model: haiku
omitClaudeMd: true
```

The same list with `mandatory: true` writes nothing and is refused with:

```text
<config>: maestro.subagents — has no antagonist
```
