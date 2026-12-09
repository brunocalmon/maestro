---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-07
---

# Architecture

The target design is the [workflow spec](../../workflow/spec.md); its diagrams are
in [`docs/workflow/visuals/`](../../workflow/visuals/). Decisions are in
[`docs/adr/`](../../adr/README.md), indexed for this ticket in
[`adr/000-index.md`](adr/000-index.md). This page does not repeat them.

## Agent model (ADR 0011, 0012, 0016)

| Agent | Talks to human | Memory | Writes to disk |
| --- | --- | --- | --- |
| maestro | yes (only one) | yes (only one) | yes: registers, AUDIT, LOGBOOK, wiki consolidation |
| executor | no | none, clean session per call | yes, inside the briefing scope |
| antagonist | no | none, clean session per call | no (read-only) |

## What exists today

The kit is not built yet: there are no ticket templates, kit skills, `executor`
or `antagonist` definitions, `ticket` commands or workflow hooks. Requirement by
requirement: [enforcement matrix](../../workflow/enforcement-matrix.md).

## Documentation conventions

- Spec-first, Wiki style: an index with a link table; one concern per page.
- Reading order: context and problem → mini-world → requirements → core invariants → interfaces → high-level design → deep dives → decisions → gaps.
- Visuals: SVG in `visuals/` for overview diagrams; Mermaid for processes, sequences, state machines and decision flows.
- Decisions as atomic ADRs in `docs/adr/`; findings in FINDINGS; everything done in LOGBOOK.
- Language: the one set in `.maestro/config.yaml` (`en_US`).
