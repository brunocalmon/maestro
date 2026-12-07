# Architecture

> **Agent:** follow the documentation conventions below. Decisions are not argued here: link the ADR in [Decisions](adr/000-index.md).

## Documentation conventions

1. **Spec-first, Wiki style:** a portal/index with a table of links and the description of each page; segregated pages, one concern per page; easy to follow; no noise.
2. **Reading order:** context and problem → mini-world → requirements (functional and non-functional) → core (invariants) → interfaces/contracts → high-level design → deep dives → decisions → gaps. Problem before solution.
3. **SVG versus Mermaid:**
   - **SVG** (or HTML/canvas, if interaction is needed) for design and the big picture, in a separate file in `visuals/`, referenced with `![text](visuals/file.svg)`. Never paste a large SVG/HTML inside the markdown.
   - **Mermaid** for processes, sequences, state machines and decision flows, inline and short. Do not use it for the big picture.
4. **Evidence and traceability:** decisions in atomic ADRs (one per decision); findings in [Findings](FINDINGS.md); everything that was done in [Logbook](LOGBOOK.md).
5. **Language:** the one configured for this repository (`.maestro/config.yaml`).

## High-level design

![<big picture>](visuals/<file>.svg)

<short narrative>

## Flows and sequences

```mermaid
sequenceDiagram
    participant A as <actor>
    participant B as <component>
    A->>B: <message>
    B-->>A: <response>
```

## Impacted components

| Component | Change | Risk |
|---|---|---|
| <component> | <change> | <risk> |

## Contracts

| Contract | Producer | Consumer | ADR |
|---|---|---|---|
| <endpoint, event or record> | <producer> | <consumer> | <link> |
