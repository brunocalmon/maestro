# Step 119 — global acceptance criterion 9 (FIND-INT-086)

Work in `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.
Read the criterion (`docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`, "Global
acceptance criteria", 9), FIND-INT-086, ADR 0017 and ADR 0024.

## Task (tests first)

1. `maestro ticket check` gets one more step, `D1`, on the orchestration plan:
   - FAIL when the ticket has a delegation record (a file in `delegations/`
     other than a README) and `AUDIT.md` has no approved plan. Reuse
     `orchestrationPlan` and the same reading of "approved" as
     `guard-delegation-plan`; do not write a second parser.
   - FAIL when an agent of the project (`maestro.subagents` or the default
     agents, as projected) declares a model ranked above the factory default of
     its role (`defaultAgentDeclarations`) and no approved plan of the ticket
     has a table row naming that role and that model. Rank: haiku < sonnet <
     opus, fable. `inherit` is never judged. A model name outside the ranking
     is a WARN.
   - OK otherwise, including a new ticket with no delegation.
2. `maestro doctor`, only with `workflow.enabled` and on a ticket branch with a
   ticket folder, runs the check of that ticket: each FAIL step is a doctor
   FAIL (exit 1), each WARN a doctor WARN. Read only. Nothing changes with the
   workflow off or outside a ticket.
3. Record the decision (the two definitions above and why) in a new ADR with
   the next free number, status PROPOSED, and its line in `docs/adr/README.md`.
4. Update what states the old behaviour: `docs/workflow/` (operating guide
   limits, ticket commands, enforcement matrix), templates or skill texts that
   count the checks.
5. Version 2.1.114 (`package.json`, lock file); the build records the checksum.

## Check against this repository

After the build, `node dist/cli.js ticket check` must pass here without editing
past records of `AUDIT.md`. If it does not, report why instead of bending the
rule or the records.

## Limits

Only these items. No commit, no push. No `setup` here or in the main checkout,
no global install, nothing under the real HOME. Temporary files only in the
directory printed by
`node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`; no `tmp clean`.

## Return

Files changed, tests added (red then green), exit codes of `npm run build` and
`npm run verify`, what was not run, anything found outside the scope.
