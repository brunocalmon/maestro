## Role

Checker, READ ONLY. Work in `/home/bcalmon/Projects/maestro-wt-phase7`. Do not edit, create or delete files, do not commit.

## Task

Mechanical checks, report only facts:

1. Every relative markdown link in `docs/adr/0025-*.md`, `docs/adr/0026-*.md`, `docs/adr/0027-*.md`, `docs/workflow/ticket-commands.md`, `docs/workflow/task-life-cycle.md`, `docs/README.md`, `docs/adr/README.md`, `docs/tickets/CLAUDE-KIT-001/NEXT-SESSION.md` resolves to an existing file (list each broken link with file:line).
2. `docs/adr/README.md` lists ADRs 0025, 0026, 0027 with the status written in each ADR file (list mismatches), and says the next free number is 0028 (check that no file `docs/adr/0028-*` exists).
3. Every `maestro ...` command and flag cited in `docs/workflow/ticket-commands.md` and `resources/skills/ticket-init/SKILL.md` exists: run `node dist/cli.js ticket --help`, `ticket init --help`, `ticket progress --help`, `ticket status --help`, `ticket check --help`, `task --help` and compare (list each cited flag that the help does not show).
4. In `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`, the rows T-1..T-8 and T-1a exist and none is duplicated; in `docs/tickets/CLAUDE-KIT-001/FINDINGS.md` the rows FIND-INT-064, 065, 066 exist and their status text matches the file under `docs/findings/` (or `docs/findings/internal/`) if there is one.
5. `docs/adr/0027-*.md` "Implementation notes" numbers are consecutive without gaps or repeats (list the numbers).
6. Count the tests of `tests/ticket-*.test.ts` files only if `npx vitest run tests/ticket-*.test.ts` finishes in under 2 minutes; report the number of files and tests.

## Expected output

At most 30 lines: for each of the six checks, PASS or the list of facts that fail. No opinions, no fixes.
