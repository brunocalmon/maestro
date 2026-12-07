# Methodology

> **Agent:** record all methodologies and patterns used in this task.
> This page follows the documentation conventions in [Architecture](ARCHITECTURE.md): spec-first Wiki style, one concern per page, reading order (context and problem → mini-world → requirements → core → interfaces/contracts → high-level design → deep dives → decisions → gaps; problem before solution), SVG in `visuals/` for the big picture and inline Mermaid for processes, atomic ADRs (one per decision), the repository's configured language.

## Discovery and refinement

| Method | How it was used |
|---|---|
| Grilling | <...> |
| Overlap analysis | <...> |
| Inspection of logs and database | <...> |

## Decision and review

| Method | How it was used |
|---|---|
| Dual-agent loop | <...> |
| ADR granularity | <...> |
| Acceptance criteria | <...> |

## Architecture patterns

| Pattern | Used? | Where / why not |
|---|---|---|
| Hexagonal | <yes/no> | <...> |
| Contract-First | <yes/no> | <...> |
| Outbox | <yes/no> | <...> |
| Idempotency | <yes/no> | <...> |
| Eventual consistency | <yes/no> | <...> |
| Immutability | <yes/no> | <...> |

## Tests and validation

| Method | How it was used |
|---|---|
| TDD | <...> |
| Zero-mock policy | <...> |
| Testcontainers | <...> |
| WireMock | <...> |
| 3-layer E2E (response, logs, persistence) | <...> |

## Observability and operation

| Practice | How it was used |
|---|---|
| Structured logs | <...> |
| Metrics | <...> |
| Error traceability | <...> |
