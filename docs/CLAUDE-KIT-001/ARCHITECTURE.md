---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-06
---

# Architecture

Placeholder created in Phase 0. It is filled in Phase 3 (spec adaptation) and
updated per phase. Nothing is decided here yet.

## Agent model (decisions D10–D17, see `adr/000-index.md`)

| Agent | Talks to human | Memory | Writes to disk |
| --- | --- | --- | --- |
| maestro | yes (only one) | yes (only one) | yes: registers, AUDIT, LOGBOOK, wiki consolidation |
| executor | no | none, clean session per call | yes, inside the briefing scope |
| antagonist | no | none, clean session per call | no (read-only) |

## Documentation conventions

- Spec-first, Wiki style: an index with a link table; one concern per page.
- Reading order: context and problem → mini-world → requirements → core invariants → interfaces → high-level design → deep dives → decisions → gaps.
- Visuals: SVG in `visuals/` for overview diagrams; Mermaid for processes, sequences, state machines and decision flows.
- Decisions as atomic ADRs; findings in FINDINGS; everything done in LOGBOOK.
- Language: the one set in `.maestro/config.yaml` (`en_US`).
