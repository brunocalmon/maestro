# 099 - Executor result: ADR 0028 slice 1

Version 2.1.104. `npm run build` and `npm run verify` green: 191 files, 1861 tests. Nothing committed.

## What changed

- New `src/docs/layout.ts`: `KINDS` (tickets, findings, adr, rfcs, prds, brainstorms, discussions, issues, workflow, agents), `ROOT_FILE` (README.md), `TEMPLATE_DIR`, `FINDINGS_PARTS`, `kindFolder` (honors `docs.adr`), `ticketFolder`/`ticketPath` (the one function for the ticket directory), `templateFolder`, `MIGRATE_HINT`, `oldLayoutHint`.
- New `src/docs/init.ts` and `src/docs/command.ts`: `maestro docs init`. D1 git tree and docs settings; D2 folders and 3-line READMEs (findings gets internal, external, archived); D3 `tickets/_template/` from the shipped template; D4 `docs/README.md`. Never overwrites; a file where a folder is needed is FAIL D2 with nothing created (exit 1); usage errors exit 2. `createLayout` does not need git, so `setup` can call it.
- `src/cli.ts` registers `docs`. `src/setup/run.ts` calls `createLayout` after `deliverTemplates` in both write paths. `src/setup/templates.ts` delivers the template to `<docs.root>/tickets/_template`.
- Readers switched to `<docs.root>/tickets/<ticket>/`: `src/ticket/{context,init,adopt,command}.ts`, `src/guards/{ticket-state,run}.ts`, skills (`ticket-init`, `ticket-analyze`, `delegate` and its workflow-rules, `ticket-verify`), `resources/templates/{INDEX.md,adr/000-index.md}`, `docs/workflow/{spec,enforcement-matrix,ticket-commands}.md`.
- Old-layout message ("run `maestro docs migrate --dry-run`"): ticket commands (R1, no folder found), adopt A1, delegation-plan guard Found line. The silent-allow guards print nothing when the folder is missing, so they carry no hint.

## Tests

New: `tests/docs-init.test.ts` (6), `tests/ticket-old-layout.test.ts` (3), one in `hooks-guard-delegation-plan`, one in `ticket-adopt`, one in `setup-delivers-templates` (setup creates the tree, idempotent). Total 1861 passing.

## Assertions changed on purpose (path only, none deleted or relaxed)

- `tests/ticket-fixtures.ts`: template copied to `docs/tickets/_template`; `seedTicket` writes `docs/tickets/<id>`.
- `hooks-guard-approval-gate`, `-delegation-plan`, `-pr-draft`, `-push`, `hooks-stop-logbook` (regex `docs/tickets/NEW-1/INDEX.md`): ticket folder under `tickets/`. The test "looks for the ticket folder under docs.root" now uses `records/tickets/ABC-1/`.
- `ticket-adopt`, `ticket-progress`, `ticket-status`, `ticket-hardening`: expected paths in messages and git paths (`docs/tickets/TKT-1/...`).
- `ticket-init`: paths, the `docsEntries` helper now lists `docs/tickets/`, and "I2 refuses a missing template" expects `docs/tickets/_template/`. "uses workflow.docs.root and workflow.ticket.pattern" changed: the template now follows `docs.root`, so the test uses root `records`, copies the template to `records/tickets/_template` and expects `records/tickets/T7/` (it used `tickets` before, with the template at a fixed `docs/_template`).
- `setup-delivers-templates`: `DELIVERED` and template paths moved to `docs/tickets/_template/...`.
- `setup-surface`, `mcp-surface`: the COMMANDS key list gained `docs`.

## Open points

- Step ids D3 and D4 are beyond the ADR's D1/D2.
- `docs init` copies missing template files without recording checksums; setup records them as before.
- The template location (`<docs.root>/tickets/_template`) follows the proposal left open in ADR 0028.
- `node dist/cli.js ticket check` now does not find this repo's own ticket (still at `docs/tickets/CLAUDE-KIT-001/`); expected until slice 4.
- Not done, out of scope: migrate, folder guard, check step S1, doctor FAIL.
