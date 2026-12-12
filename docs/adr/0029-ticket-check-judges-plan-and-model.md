---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-12
---

# ADR 0029 — `ticket check` and `doctor` judge the orchestration plan and the declared models

## Status

ACCEPTED on 2026-12-12 by the human. Origin:
[discussion](../discussions/2026-12-12-ticket-check-plan-and-model.md).
Extends [ADR 0017](0017-cheapest-model-approved-plan.md) and
[ADR 0024](0024-delegation-needs-recorded-plan.md): it replaces the consequence
of ADR 0024 that says `ticket check` and `doctor` do not check the plan.
Addresses FIND-INT-086 (see
[FINDINGS.md](../tickets/CLAUDE-KIT-001/FINDINGS.md)).

## Context

Global acceptance criterion 9 of
[REQUIREMENTS.md](../tickets/CLAUDE-KIT-001/REQUIREMENTS.md) asks that
`ticket check` and `doctor` fail on a delegation without an approved plan, and on
a model above the default without approval. ADR 0017 names the same checks. Only
the `guard-delegation-plan` hook existed, and it does not look at the model. The
criterion does not say what a recorded delegation is, what "above the default"
compares, or what counts as the approval of a model.

## Options evaluated

What shows that a delegation happened:

- **A delegation record in `delegations/`** — pros: the file the flow already
  asks for, readable after the session / cons: a delegation made without a record
  is not seen.
- **Entries of `LOGBOOK.md` or the session transcript** — pros: would see more /
  cons: free text, or a file outside the repository.

What shows the model used:

- **The model each agent definition of the project declares** — pros: in the
  config, deterministic / cons: a model chosen in one call is not seen.
- **The "Chosen model" column of every plan row against the default** — pros:
  per task / cons: the rows are the approval itself, so there is nothing left to
  compare them with.

## Decision

`ticket check` gets the step `D1`, which fails when the ticket has a delegation
record and no approved orchestration plan, or when an agent of the project
declares a model ranked above the factory default of its role and no approved
plan of the ticket has a row with that role and that model, and `doctor` runs the
same check on the ticket of the current branch.

Delegation record:

- A file in `<docs.root>/tickets/<id>/delegations/`, other than `README.md`,
  `000-README.md` and `briefing.md`. `ticket init` copies the template folder,
  which holds the last two, so counting them would fail every new ticket.
  Folders and names that start with a dot are not records.
- "Approved" is read exactly as the guard reads it (the last
  `## Orchestration plan` section), by the same code.

Model above the default:

- The agents are those `setup` projects: the maestro and the `maestro.subagents`
  entries, or, without that list, the enabled agents among the three defaults.
- The default is the model of the agent's role in the factory declarations of
  the kit, not in the project's config.
- Rank: `haiku` < `sonnet` < `opus`, `fable` (the last two are equal).
  `inherit` is never judged. The factory default of the maestro is `inherit`, so
  no model of the maestro is above it. A name outside the ranking is a `WARN`.
- The approval is a row of any approved plan section of the ticket, not only the
  last: an approval given for an earlier phase stays valid. The row has the role
  under `Agent` and the model under `Chosen model`; `Recommended model` does not
  count.

`doctor`:

- Runs only with `workflow.enabled`, on a ticket branch whose ticket folder
  exists. Each `FAIL` step of the check is a doctor `FAIL` (exit 1) and each
  `WARN` step a doctor `WARN`, the steps other than `D1` included. It writes
  nothing.

## Consequences / trade-offs

- A ticket with a delegation record made before any plan existed now fails until
  a person records a decision.
- The agent can write the record and the approval itself; the check reads what is
  written, not who decided.
- A model passed in one delegation call, or written by hand into
  `.claude/agents/`, is not judged by `D1`. `doctor` already warns about an agent
  file that differs from what `setup` writes.
- A delegation that left no record is not seen.
- A model given as a full model id is unranked: a `WARN`, not a `FAIL`.
- When the `maestro.subagents` list is refused or the config cannot be read, the
  models are not checked and `D1` says so with a `WARN`.
- `doctor` on a ticket branch can now exit 1 for any `FAIL` of `ticket check`.

## Validation criteria

- `tests/ticket-check-plan.test.ts`: each `FAIL`, `WARN` and `OK` of `D1`.
- `tests/doctor-ticket-check.test.ts`: the findings on a ticket branch, and that
  nothing is added with the workflow off or outside a ticket.

## Contracts and payloads

An agent above its default, in `.maestro/config.yaml`, and the plan row that
approves it:

```yaml
agents:
  executor:
    model: opus   # the factory default of the role is sonnet
```

```markdown
## Orchestration plan

| Agent | Task | Chosen model |
|---|---|---|
| executor | add the guard | opus |

**Decision:** approved
```

Without that row, `maestro ticket check` prints, and exits 1:

```text
FAIL D1 agent executor declares model opus, above the default sonnet of the executor role, and no approved plan in AUDIT.md has a row with executor under "Agent" and opus under "Chosen model"
```

and `maestro doctor` reports the same message in the area `ticket`, after the
ticket id.
