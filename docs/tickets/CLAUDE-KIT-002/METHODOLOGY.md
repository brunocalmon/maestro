# Methodology

## Discovery and refinement

| Method | How it was used |
|---|---|
| Grilling | Not run while writing the analysis: the three decisions came taken in the briefing |
| Overlap analysis | The RFC and FIND-INT-070 were compared with the code of `src/config/`, `src/cli.ts` and the hooks |
| Inspection of logs and database | Not applicable: there is no database; `.maestro/config.yaml` and the project files of this repository were read |

## Decision and review

| Method | How it was used |
|---|---|
| Dual-agent loop | The executor writes the delivery; rounds and verdicts are recorded in [Audit](AUDIT.md) |
| ADR granularity | One decision per ADR: sync (0035), report (0036), hook (0037) |
| Acceptance criteria | Binary, each with its verification, in [Overview](OVERVIEW.md) |

## Architecture patterns

| Pattern | Used? | Where / why not |
|---|---|---|
| Hexagonal | no | The existing modules inject their file and environment access where needed; no new layering |
| Contract-First | yes | Command outputs and hook input and output are fixed in the ADRs before the code |
| Outbox | no | No messaging |
| Idempotency | yes | A second `config sync` changes nothing |
| Eventual consistency | no | One local file |
| Immutability | no | The config is edited in place; filled values are left as they are |

## Tests and validation

| Method | How it was used |
|---|---|
| TDD | Planned for the implementation: the failing test first |
| Zero-mock policy | Planned: real temporary folders and the real translated hook script |
| Testcontainers | Not used: no service to run |
| WireMock | Not used: no network call |
| 3-layer E2E (response, logs, persistence) | Planned as output, exit code and file content before and after; there are no logs |

## Observability and operation

| Practice | How it was used |
|---|---|
| Structured logs | None: the commands print plain lines |
| Metrics | None: a local command line tool |
| Error traceability | Each line names the key, the source file or the reason the config was not read |
