# Architecture

## Documentation conventions

1. **Spec-first, Wiki style:** a portal/index with a table of links and the description of each page; segregated pages, one concern per page; easy to follow; no noise.
2. **Reading order:** context and problem → mini-world → requirements (functional and non-functional) → core (invariants) → interfaces/contracts → high-level design → deep dives → decisions → gaps. Problem before solution.
3. **SVG versus Mermaid:**
   - **SVG** (or HTML/canvas, if interaction is needed) for design and the big picture, in a separate file in `visuals/`, referenced with `![text](visuals/file.svg)`. Never paste a large SVG/HTML inside the markdown.
   - **Mermaid** for processes, sequences, state machines and decision flows, inline and short. Do not use it for the big picture.
4. **Evidence and traceability:** decisions in atomic ADRs (one per decision); findings in [Findings](FINDINGS.md); everything that was done in [Logbook](LOGBOOK.md).
5. **Language:** the one configured for this repository (`.maestro/config.yaml`).

## High-level design

One detection, read from the files of the project root, has two users:
`config sync`, which writes the empty values, and `context`, which only compares.
The session-start hook is a thin caller of `context`. No picture: the design is
this chain and the table of components.

## Flows and sequences

```mermaid
sequenceDiagram
    participant CC as Claude Code
    participant H as maestro-context-session
    participant C as maestro context
    participant R as Repository
    CC->>H: SessionStart (agent_type)
    alt agent_type is maestro
        H->>C: run in the project directory
        C->>R: read config and evidence files
        C-->>H: drift lines, or nothing
        H-->>CC: additionalContext, only with drift
    else any other session
        H-->>CC: nothing
    end
```

The fix is a separate step that a person or the maestro runs:
`maestro config sync`, `maestro setup` or an edit, as the reminder line says.

## Impacted components

| Component | Change | Risk |
|---|---|---|
| New module in `src/config/` | Detection of the four values | A wrong value written into an empty key |
| New module in `src/config/` | `config sync`: fill and report | Losing comments or layout of a hand-edited file |
| New module in `src/config/` | `context`: compare and report | Noise from a deliberate value |
| `src/cli.ts` | Commands `config` and `context`, usage text, nothing written for an empty output | The empty-output change also reaches `guard`, whose callers capture the output |
| `resources/hooks/maestro-context-session.md` | New hook, installed by `setup` in every project | The `agent_type` assumption |
| `tests/hooks-corpus.test.ts` | The count of hooks goes from 17 to 18 | None |
| Version files | Patch bump, required by `scripts/check-version-checksum.mjs` | None |

Reused as they are: `loadConfigFile`, `findInvalidBlocks` and
`describeInvalidBlock` (`src/config/`), and the hook wrapper
(`src/hooks/claude-code.ts`).

## Contracts

| Contract | Producer | Consumer | ADR |
|---|---|---|---|
| Detection table, `config sync` output and written keys | `maestro config sync` | Person, maestro | [ADR 0035](../../adr/0035-config-sync-fills-empty-project-values.md) |
| Drift lines and reminder line | `maestro context` | Person, hook | [ADR 0036](../../adr/0036-context-reports-config-drift.md) |
| `SessionStart` input and `additionalContext` output | The hook | Claude Code | [ADR 0037](../../adr/0037-session-start-hook-gives-context-to-the-maestro.md) |
