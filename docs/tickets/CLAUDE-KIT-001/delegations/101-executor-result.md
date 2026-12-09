# 101 - Executor result: ADR 0028 slice 3

Version 2.1.106. `npm run build` and `npm run verify` green: 194 files, 1895 tests (1874 before, 21 new). Nothing committed. This repository was not migrated (slice 4), so its own `ticket check` and `doctor` FAIL now with `maestro docs migrate --dry-run`; that is expected.

## What changed

- Guard `guard-docs-layout` (`maestro guard docs-layout`): `src/guards/run.ts` (`layoutGuard`, `layoutDenial`, name in `GUARDS`), `src/guards/shell-commits.ts` (`findCreations`: what `mkdir`, `mv`, `cp`, `git mv` would create, following `cd`, `bash -c`, `-t`, and a destination that is an existing folder), `src/docs/layout.ts` (`KINDS_TEXT`, `acceptedNames`: ten kinds plus the first segment of `docs.adr` inside the root), `resources/hooks/guard-docs-layout.md` (tools: Edit, Write, MultiEdit, NotebookEdit, Bash, shell MCP; blocking; before-tool). Delivered by setup from the resource front matter. The refusal is Rule/Found/Do and names the ten kinds. It judges creation only: a path inside a kind, outside the docs root, README.md alone, or an entry that already exists is allowed.
- `src/docs/scan.ts` (new): old-layout detection, the FAIL text, and the list of entries outside the layout.
- `ticket check` step `S1` (`src/ticket/check.ts`, after O1): FAIL in the old layout (any `<root>/<name>` folder matching the ticket pattern with INDEX.md, even if the asked ticket is in the new layout) with `old layout found (docs/T/); run \`maestro docs migrate --dry-run\``; WARN per folder outside the kinds, loose file other than README.md, or tracked root `docs/findings/`; otherwise OK. Never FAIL for the WARN cases.
- `maestro doctor` (`src/doctor/maestro.ts`, `diagnoseLayout`): `FAIL docs` with the same message, only in the old layout, so the new-layout counts did not change.
- `src/extensions/router.ts`: the hooks fallback block names `guard-docs-layout`.
- Records: `docs/workflow/enforcement-matrix.md` (row, with what it cannot see: programs not hooked, redirections, `touch`, `tar`, MCP file tools, FIND-INT-001), hook table in `docs/workflow/spec.md`, ADR 0028 "Points left open" (guard name, hook points, step id S1, decided by the maestro), LOGBOOK entry.

## Tests

New: `tests/hooks-guard-docs-layout.test.ts` (9), `tests/docs-layout-check.test.ts` (6: S1 OK, WARN x3 with exit 0, untracked findings and configured `docs.adr`, FAIL in the old layout, FAIL when the ticket itself is old, doctor FAIL and exit 1 with new-layout silence).

Existing assertions changed on purpose (none deleted or relaxed):
- `tests/ticket-check.test.ts`: the step list now ends with `OK S1`; summaries `check: 10 OK, 0 WARN, 0 FAIL` and `check: 8 OK, 1 WARN, 1 FAIL`.
- `tests/hooks-corpus.test.ts`: hook count 16 to 17.
- Additions only: `guard-docs-layout` in the lists of `tests/hooks-fallback-block.test.ts` and `tests/hooks-guard-delivery.test.ts` (plus a matcher assertion).
- Doctor test counts: none needed.

## Decisions where the ADR was silent

- The guard allows creation of anything whose first segment already exists, so edits inside stray folders and loose files of an old layout keep working until slice 4.
- Old layout means a folder at the docs root whose whole name matches the ticket pattern and which holds INDEX.md.
- S1 treats the `docs.adr` first segment as accepted; an untracked root `docs/findings/` does not warn (tracked files only, as in migrate).
- Matrix "Requirement" column: none of the RF or RNF.

## Ambiguities

- The ADR said the guard "never blocks a path inside a kind"; a kind folder that does not exist yet is still created freely, since kinds are always accepted.
