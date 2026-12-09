## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first: add the failing tests, see them fail, then fix. Report honestly which were red before the fix and which passed vacuously.

## Task

Fix the findings of `docs/tickets/CLAUDE-KIT-001/delegations/094-antagonist-result.md` (A-1..A-9). Read it, `src/ticket/*.ts`, `tests/ticket-*.test.ts`, `docs/adr/0027-maestro-ticket-and-progress-index.md`, `docs/workflow/ticket-commands.md`. Decisions already made by the maestro (where silent, choose the safest and list it):

- **A-1** Phase is `^(0|[1-9][0-9]{0,5})$` (at most 999999) in `PHASE_RE`, so the writer and the reader share it; `progress set` with a larger value exits 2 with the reason; the reader (`readProgress`/T3) uses the same bound. Never write `1e+21`. Docs state the bound.
- **A-2** T2 requires regular readable files (`statSync().isFile()` and a read attempt); T1 FAILs (not WARN) when INDEX.md exists but cannot be read; `status` says "not a readable file" instead of "file missing" for that case.
- **A-3** `adopt` A4 prints a WARN-style line (keep it exit 0) unless there is exactly one begin marker before exactly one end marker; say that `check` T4 will fail. Reuse `nextSessionBlock`.
- **A-4** Refuse a symlinked `PROGRESS.yaml` / `NEXT-SESSION.md` (A4 and P2 FAIL, nothing written). Document it.
- **A-5** Reword the `--adopt` write failure so it never says "nothing was changed" when the first rename happened (name which files may have changed). No rollback.
- **A-6** A duplicate front-matter key in INDEX.md is FAIL T1 (and FAIL A2 in adopt); the CRLF reason names CRLF.
- **A-7** After the pattern match, reject ids containing `/`, `\`, or equal to `.` or `..` (exit 2) in `isTicketId`.
- **A-8** `--help`/`-h` counts only in flag position (not as a flag value): `init --ticket GH-4 --mode --help` exits 2.
- **A-9** Tests for each fix, plus: INDEX.md and PROGRESS.yaml as directories, a symlinked file, duplicate keys, CRLF in adopt, a custom pattern `.+` with `../x`. Real git and real directories, no mocks.
- Doc nit: ADR 0027 says `git rev-parse --abbrev-ref HEAD`; the code uses `symbolic-ref`; fix the ADR text.
- Update ADR 0027 (new steps/limits in "Implementation notes", status stays PROPOSED), `docs/workflow/ticket-commands.md` and `REQUIREMENTS.md` where behavior changed. Add a line in the finding file `docs/findings/internal/FIND-INT-066-ticket-adoption-gap.md`? No: leave it.

## Constraints

Do not change `src/task/` or `guard-destructive`. Do not relax or delete any existing assertion (if one must change because behavior changed on purpose, list it by name). Version bump `npm version patch --no-git-tag-version` once, after the last `src/` or `resources/` edit (the checksum gate fails otherwise). Do not commit or push. No Co-Authored-By trailer. Temporary files only in the directory printed by `node dist/cli.js task tmp new --label 096b-work`; never `mktemp -d`.

## Verification

`npm run verify` exit 0; `git status` shows only intended files; each of A-1..A-8 reproduced red then green with the antagonist's repro (A-1 `--phase 1000000000000000000000`, A-2 INDEX.md as a directory, A-4 symlink, A-7 `.+` pattern, A-8 `--mode --help`).

## Expected output

At most 30 lines: per finding the file changed and the test (red/green), choices made where the brief was silent, assertions changed (names), what you did not do, final `npm run verify` and version.
