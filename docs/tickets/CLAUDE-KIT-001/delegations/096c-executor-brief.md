## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first: failing test, see it red, then fix. Report honestly which were red and which passed vacuously.

## Task

Fix the findings of `docs/tickets/CLAUDE-KIT-001/delegations/097-antagonist-result.md`. Read it, `src/ticket/*.ts`, `tests/ticket-hardening.test.ts`.

- **B-1** A FIFO (or any non-regular file) as INDEX.md, PROGRESS.yaml or NEXT-SESSION.md must never hang `check`, `status` or `init --adopt`, nor `progress set`. Make the shared reader (`readText`) return null unless the path is a regular file (use `statSync`/`lstat` without opening it; never open a FIFO), and make every caller report "not a readable file" like the A-2 cases. Test with a real FIFO (`mkfifo`; skip the test on a platform without it) for each file and each command, with a timeout so a regression fails fast instead of hanging the suite.
- **B-2** The front-matter reader must not treat `constructor`, `toString`, `__proto__` and other Object.prototype names as duplicates (`Object.create(null)`, a Map or `Object.hasOwn`). Test each of these keys in INDEX.md: `check` gives no FAIL and `setFrontMatter` still edits correctly.
- **B-3** Detect CRLF on the closing `---` line too, so a front matter with mixed endings is reported as CRLF. Test it.
- **Parallel `progress set`:** run 6 parallel `node dist/cli.js ticket progress set` calls in a throwaway ticket (temp dir from `node dist/cli.js task tmp new --label 096c-work`) and report exactly what each loser prints and exits with. Required behaviour: a loser must exit non-zero with a clear message naming the lock/concurrent writer and saying nothing was written (never a silent loss, never a corrupt PROGRESS.yaml); the winner writes. If the code already does this, add a test (real child processes, or the lock directly) and document it in ADR 0027 and `docs/workflow/ticket-commands.md`. If it does not, fix it. Also say whether a stale lock left by a killed process can block the ticket forever and how it is cleared (by the tool, not by hand); if it can, fix that with the smallest safe rule and test it.
- Docs: ADR 0027 implementation notes (next numbers after 20), `docs/workflow/ticket-commands.md`, `REQUIREMENTS.md` (a row), status stays PROPOSED.

## Constraints

Do not change `src/task/` or `guard-destructive`. Do not relax or delete an existing assertion (list by name any that must change on purpose). Version bump `npm version patch --no-git-tag-version` once, after the last `src/` or `resources/` edit. Do not commit or push. No Co-Authored-By trailer. Temporary files only in the directory printed by `node dist/cli.js task tmp new --label 096c-work`; never `mktemp -d`.

## Verification

`npm run verify` exit 0; `git status` shows only intended files; each of B-1..B-3 red then green; the FIFO repro (`mkfifo docs/T-1/INDEX.md`) run by hand with `timeout 5` against `dist/cli.js` for `check`, `status`, `init --adopt` and `progress set`, exit codes reported.

## Expected output

At most 30 lines: per finding the file changed and the test (red/green), what each loser of the parallel run printed and exited with, the stale-lock answer, choices where the brief was silent, assertions changed (names), final `npm run verify` and version.
