# Step 129 — antagonist: round 4, limited to the two blocking findings of round 3

## Role

antagonist

## Task

In the worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`,
judge the fix made after round 3 (`git diff 2fe4e74..HEAD`). The human authorised this extra
round for two points only:

- B1: `C6` counted the rounds of a delivery over the whole ticket, so sound rounds failed once
  a delivery recurred. Rule approved by the human: the 3-round limit counts the rounds since
  the last sound approval of the delivery, which also restarts the cited antagonist
  delegations and the escalation.
- B2: `docs/workflow/operating-guide.md` and the RF-10 row of
  `docs/workflow/enforcement-matrix.md` said nothing checks the number of rounds or the
  briefing.

Everything else was judged in round 3 and passed; judge it again only where this diff changes it.

## Acceptance criteria

The nine rows of the table are these. A row untouched by the diff is `PASS`, with "round 3,
unchanged" as evidence, unless it was B1 or B2 (rows 2, 3 and 9 of round 3).

1. `maestro ticket init|status|check` and `doctor` still do what they did, with tests.
2. B1 is closed: four sound approved rounds of one delivery pass; a reopened analysis approved
   again passes; four rounds without approval and without escalation still fail; an unsound
   `APPROVED` restarts nothing.
3. B2 is closed, and documents, skills, router and help state the new rule consistently.
4. ADR 0030 states the rule, its origin and the human's approval.
5. Setup, agents, config and hooks: not broken by the diff.
6. Claude-only cleanup and history: not broken by the diff.
7. Delegation discipline and task wiki: not broken by the diff.
8. `npm run verify` is green; the new tests are real and write nothing into the repository.
9. The end-to-end runs logged in `e2e-phase9.txt` match the build, and the matrix agrees with
   itself about `C6`.

A criterion is `FAIL` or `WARN` only if something it asks for in so many words is not met, or
you reproduced a critical finding in this diff: loss or overwrite of the user's files, a
security or permission failure, a wrong `FAIL` or `OK` on records made the way the kit says, a
broken install or upgrade, or a red `verify`. Anything else is an observation that lowers no
criterion.

## Context

`docs/tickets/CLAUDE-KIT-001/`, `docs/workflow/`. Installed copies under `.claude/` stay old
until `setup` runs, after the merge. Records below delegation 123 give `WARN` (ADR 0030).

## Constraints

Read only: no edit, commit, push, GitHub comment or `maestro setup` on this repository. Do not
read `AUDIT.md` or files under `delegations/` other than this one. Temporary files only in the
directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`; do not run
`task tmp clean`.

## Verification

`npm run verify`; `node dist/cli.js ticket check` (a `FAIL C11` for step 129 and a `FAIL C6`
"needs a round with VERDICT: APPROVED" are expected until your verdict is recorded); reproduce
B1's cases in a temporary project.

## Expected output

A table with the columns `#`, `Criterion`, `Result`, `Evidence`, rows 1 to 9, each result
`PASS`, `WARN` or `FAIL`; then any blocking finding with a way to reproduce it; then
observations; then one last line `VERDICT: APPROVED`, `VERDICT: CHANGES_REQUIRED` or
`VERDICT: ESCALATE_TO_HUMAN`. `APPROVED` with nine `PASS`.
