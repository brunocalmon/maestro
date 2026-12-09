## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first: write the failing tests, see them fail, then implement. Report honestly which tests were red before the code and which passed vacuously.

## Task

FIND-INT-066 (`docs/findings/internal/FIND-INT-066-ticket-adoption-gap.md`): a ticket folder that predates the tool has no `PROGRESS.yaml`, so `progress set` fails with P2 and `init` refuses the folder. Add `maestro ticket init --ticket <id> --adopt` (human decision A). Read `docs/adr/0027-maestro-ticket-and-progress-index.md`, `src/ticket/init.ts`, `command.ts`, `files.ts`, `tests/ticket-init.test.ts`, `tests/ticket-fixtures.ts`.

Behaviour (the maestro's decisions; where you find a gap, choose the safest option and list it):

1. `--adopt` is a boolean flag; `parseFlags` is strict `--flag value` pairs, so extend the parser without loosening it (unknown flags, repeats and a stray value still exit 2). With `--adopt`, `--mode` is refused with exit 2 (the mode is read from the folder); without it, `--mode` stays required. `--ticket` stays required.
2. Steps, stopping at the first FAIL, numbered `A1..` and printed like the other steps:
   - A1 `<docs-root>/<id>/` exists and is a directory (not a symlink to elsewhere), else FAIL, exit 1, message says to run `ticket init` without `--adopt`.
   - A2 `INDEX.md` exists with front matter `ticket: <id>` and `mode: full|local`, else FAIL naming what is missing or wrong (never edit INDEX.md).
   - A3 `PROGRESS.yaml`: if missing, create it with `entries: []` (same renderer as `init`); if present, leave it untouched (do not even validate beyond what `check` does).
   - A4 `NEXT-SESSION.md`: if missing, create it as `init` does; if present with both markers, leave it; if present without markers, append an empty delimited block at the end and change nothing else in the file; if present with only one marker, FAIL (ambiguous, change nothing).
3. Never overwrite or delete anything; writes are atomic (temp file in the same folder, rename; remove only that temp file on error). Nothing is written when any step fails before the writes (do all checks first, then write).
4. Idempotent: when nothing is missing, exit 0 and print that there was nothing to adopt. It does not touch git, LOGBOOK.md or any other file.
5. Output ends with a `next:` line (run `maestro ticket progress set` for each phase, fill the block of NEXT-SESSION.md).

Also: usage texts (`USAGE_TICKET_INIT`, top-level usage), ADR 0027 (amend the init section and Q62 text with `--adopt`, add the case to the validation criteria and to the "Implementation notes"; status stays PROPOSED), `docs/workflow/ticket-commands.md`, `resources/skills/ticket-init/SKILL.md` (the resume case: an existing folder without `PROGRESS.yaml` uses `--adopt`), `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md` (a T-row). Add assertions to the existing wording tests if they list the init flags. FIND-INT-066 becomes "fixed pending review" (FINDINGS.md row and the finding file); do not archive it.

## Constraints

Do not change `src/task/`, `guard-destructive` or the behaviour of `init` without `--adopt` (its tests stay green and unedited). Do not relax any existing assertion. No mocks; real git and real directories. Version bump `npm version patch --no-git-tag-version` (packaged resource changed). Do not commit or push. No Co-Authored-By trailer. Temporary files only in the directory printed by `node dist/cli.js task tmp new --label 096-work`; never `mktemp -d`.

## Verification

`npm run verify` exit 0; every flag cited exists in `node dist/cli.js ticket init --help`; `git status` shows only intended files. Cases to test at least: folder missing; not a directory; INDEX.md missing, wrong ticket, bad mode; PROGRESS.yaml missing and present; NEXT-SESSION.md missing, with markers, without markers, with one marker; idempotent second run; `--adopt` with `--mode`; no file overwritten (compare bytes before/after); a failure before the writes leaves the folder byte-identical.

## Expected output

At most 30 lines: files changed, tests added (red/green honesty), choices made where this brief was silent, what you did not do, final `npm run verify` and version.
