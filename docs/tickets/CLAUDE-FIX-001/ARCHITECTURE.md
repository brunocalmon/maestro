# Architecture

The change is small and has no new component, so there is no SVG.

## Flows and sequences

```mermaid
flowchart TD
    A[delivered file in the project] -->|skill with a separate projection source| P[write nothing, report if not shipped]
    A -->|absent, folder inside the project| W[write and record]
    A -->|equals shipped| K0[leave and record]
    A -->|equals the record, no link in the path| R[replace and re-record]
    A -->|anything else| K[keep and report]
```

## Impacted components

| Component | Change | Risk |
|---|---|---|
| `src/setup/templates.ts` | refresh unedited files | overwriting an edit |
| `src/setup/run.ts` | print refreshed and kept paths | noise |
| `src/skills/project.ts` | one folder for both paths is not a projection | dropping the entry of a real copy |
| `src/docs/init.ts` | no template written outside the project | changing `docs init` too, which shares the function |
| `resources/agents/antagonist/behavior.md`, `src/agents/delivered.ts` | new rule, replaced checksum | old text never refreshed if the checksum is missing |
| `resources/skills/delegate/**`, `resources/templates/**`, `docs/workflow/**` | same rule | two texts that disagree |

## Contracts

| Contract | Producer | Consumer | ADR |
|---|---|---|---|
| Antagonist return | antagonist | maestro | [0032](../../adr/0032-antagonist-judges-against-a-contract.md) |
| `DeliverTemplatesResult`, `install.json` | `setup` | `setup`, `doctor` | [0033](../../adr/0033-setup-refreshes-unedited-templates.md) |
