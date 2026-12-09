## Role

Antagonist, READ ONLY (no edits, no commits, no push). Work in `/home/bcalmon/Projects/maestro-wt-phase7`. Short re-check of a fix round.

## Scope

Only the diff of commit range `71e43aa..HEAD` in `src/ticket/` and `tests/ticket-hardening.test.ts` (use `git diff 71e43aa..HEAD -- src/ticket tests/ticket-hardening.test.ts`), judged against `docs/tickets/CLAUDE-KIT-001/delegations/094-antagonist-result.md` (A-1..A-9) and `096b-executor-brief.md`.

## What to attack

1. Is each of A-1..A-8 really fixed, or only for the tested input? Try variants (phase `-0`, `00`, `+1`, `1e3`, a leading space; INDEX.md as a FIFO or mode 000; a symlink to a directory; duplicate keys differing in case or trailing spaces; ids such as `a/../b`, `a\\b`, a very long id, unicode).
2. Regressions: did a fix change an output, exit code or step id that ADR 0027, `docs/workflow/ticket-commands.md` or a skill still states in the old form? Grep the docs for the old wording ("has no front matter", "file missing", "nothing was changed").
3. The new tests: vacuous assertions, tests that cannot fail; do the 4 declared vacuous guards add value?
4. New code: any new way to destroy or corrupt a file, or a `check` that says OK for a broken ticket.

Experiments only in a throwaway git repo inside the directory printed by `node dist/cli.js task tmp new --branch antagonist-097`; never `mktemp -d`. If a guard blocks a command, do not bypass it; reason from the code and say so. Check that `dist/cli.js` is newer than the last `src/ticket` edit.

## Output

At most 40 lines: findings with id (B-1, ...), severity FAIL or WARN, file:line, one-line reproduction, suggested fix; then a verdict PASS (no FAIL) or FAIL (count). Say what you could not check.
