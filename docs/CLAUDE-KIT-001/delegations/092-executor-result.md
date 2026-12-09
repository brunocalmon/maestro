# Result 092 — executor (sonnet), `maestro ticket`

Report as returned, shortened. `maestro ticket init|progress set|status|check` per ADR 0027 in `src/ticket/` (command, context, files, init, progress, status, check), registered in `src/cli.ts`; `warn()` added to `src/task/shell.ts` (task behavior unchanged); version 2.1.94. `npm run verify` re-run by the maestro: exit 0, 186 files, 1786 tests. No `--force`, `-D`, `rm -rf` or git write in `src/ticket` (grep by the maestro); the only recursive removal is `rmSync({recursive:true, force:false})` of the staging folder of `init`.

Tests: 95 ticket tests in four suites plus two surface lists; requirement map "Ticket commands" (T-1 to T-6) in `REQUIREMENTS.md`. Red run: all four suites against a stub, 91 failed, 4 passed vacuously (the stub exits 2). After the red run two assertion texts changed (wording of T4 messages; a status case given `--ticket TKT-1` because a folder without `INDEX.md` is no candidate); setup untouched.

Real output from a scratch repo (init, progress set, status, check) quoted in the report: `check` gave 7 OK, 1 WARN (L1, the LOGBOOK has no dated entry mentioning phase 1), 0 FAIL, exit 0; `status` printed `unknown (docs/DEMO-1/NEXT-SESSION.md: the block is empty)` for the empty prompt block.

Choices where the ADR was silent: outside a git working tree exit 2; repeated flags exit 2; `--ticket X` with no folder is `FAIL R1 ... run maestro ticket init` exit 1; a folder without `INDEX.md` is no candidate; wording of the OK lines is the executor's; `docs/_template` read from the git top and `init` creates the docs root; `Done` joined with ", ", several `Now` phases with "; ".
