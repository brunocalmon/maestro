# 114 — executor result: review corrections, version 2.1.111

Status: delivered and verified by the orchestrator.

## Changes

- F1: an ADR is the ticket's when `adr/000-index.md` links it or its front matter has `ticket:`. The cause was that filter, not the reader. The K2 half of F1 did not reproduce.
- F2 to F4: an origin must be an existing file outside comments and fences; L2 and L3 read the last entry only; a `Records:` line lists existing files or is `none: <reason>`, also in `stop-logbook`.
- F5: a mode-only change on a rewritten Markdown or YAML file is accepted on resume.
- F6: not fixed, recorded as FIND-INT-079.
- F7: the approval plan shows the command that runs.
- F8: `fetch-depth: 0` on the CI `test` job; not checkable locally.
- F9: ADR 0028 corrected.

## Decisions taken by the executor

- A full URL to an RFC no longer counts as origin; a folder in `Records:` is invalid; a `<!--` never closed in mid-line is ordinary text.
- When `.agents/skills` holds a folder the lock does not list, `setup` runs the installer's `--list` before approval: it writes nothing but fetches the source.
- An entry that lists a file it deleted is refused once by the hook.

## Verification (orchestrator)

`npm run verify` exits 0: 202 files, 2079 tests passed. `node dist/cli.js ticket check`: 15 OK, 0 WARN, 0 FAIL.

## Left

The `stop-logbook` row of `docs/workflow/enforcement-matrix.md` does not mention the `Records:` rule.
