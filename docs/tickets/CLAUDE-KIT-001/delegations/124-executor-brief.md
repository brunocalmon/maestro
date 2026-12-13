# Step 124 — executor: wiki and repository checks of `ticket check`

## Role

executor

## Task

Worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.
Add to `maestro ticket check` the checks below, test first.

1. Structure: every page `ticket init` creates, `adr/000-index.md` included, is present
   (`FAIL`). Today `T2` looks at four files.
2. Front matter of `INDEX.md` valid and `status` one of `DRAFT`, `ANALYSIS`, `APPROVED`,
   `IMPLEMENTING`, `VERIFYING`, `DONE`, `BLOCKED` (`FAIL`).
3. Every relative link of `INDEX.md` resolves (`FAIL`).
4. `adr/000-index.md` of the ticket lists its ADRs, which live in `docs/adr/` (ADR 0028):
   each row resolves to a file, every ADR of the ticket has a row, and each status is
   `PROPOSED`, `ACCEPTED`, `SUPERSEDED` or `REJECTED` (`FAIL`).
5. Each finding of `FINDINGS.md` has: type, evidence, new ticket or not, before or after
   the merge (`FAIL`). The template must produce findings that pass.
7. `LOGBOOK.md` is append-only: against `HEAD`, no line removed or changed (`FAIL`).
8. Test lint: a pattern of `workflow.test_lint.forbidden_patterns` found in the files of
   `workflow.test_lint.paths` is a `FAIL`.
9. Files changed on the branch outside the scope declared in a `## Scope` section of
   `OVERVIEW.md` (globs) are a `WARN`; without the section, one `WARN` that says so.
10. Every page of the ticket folder, extra pages included, is listed in `INDEX.md` (`FAIL`).

Cut-off (`checks_from` in `INDEX.md`, ADR 0030): findings carry no delegation number,
so for check 5 a ticket with the key gets `WARN` and one without it `FAIL`. Checks 1 to
4 and 7 to 10 judge the present state: make this ticket pass them honestly (list the
missing pages in `INDEX.md`, add a `## Scope` section to `OVERVIEW.md` that states the
scope this ticket really has). If one cannot pass without rewriting old records, stop on
that one and report it.

Also: update the text of `resources/skills/ticket-verify/SKILL.md` (and of any other
skill or router text) that says `ticket check` checks only structure, git and drift;
spec section 5.10 and `docs/workflow/` for all the steps; the status of FIND-INT-089 and
FIND-INT-091 (and their rows in the ticket's `FINDINGS.md`); extend ADR 0030 with what
you settle.

## Acceptance criteria

- Each check has tests that pass and fail for it, seen failing before the code.
- End to end in a temporary project: `setup`, `ticket init`, `ticket check` with no
  `FAIL` or `WARN` except those that must exist on a new ticket (say which), corrupt a
  file, `ticket check` fails with a clear message.
- `npm run verify` exits 0.
- `node dist/cli.js ticket check` here has no `FAIL` other than check 11 for this step,
  which has no result yet.

## Context

`docs/findings/internal/FIND-INT-091-ticket-check-lacks-most-of-the-14-checks.md`,
`src/ticket/check.ts`, `src/ticket/record-checks.ts`,
`docs/adr/0030-ticket-check-judges-records-with-a-cut-off.md`, `resources/templates/`.
A change in `src/` or `resources/` needs the version bump that
`scripts/check-version-checksum.mjs` asks for.

## Constraints

No commit, no push, no `maestro setup` on this repository or worktree, no change to
`REQUIREMENTS.md`, `AUDIT.md` or `LOGBOOK.md`. Do not rewrite old records. Temporary
files only in the directory printed by
`node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`.

## Verification

`npm run verify`; `node dist/cli.js ticket check`; the end-to-end run.

## Expected output

Files changed; tests and their state before and after; the commands and output of the
end-to-end run; output of `ticket check` here; every choice the text above does not
settle; what you could not do.
