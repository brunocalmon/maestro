# Step 127 — antagonist: round 3, the last, of the final verification of Phase 9

## Role

antagonist

## Task

Judge the delivery of `CLAUDE-KIT-001`: branch `feat/CLAUDE-KIT-001` against `origin/main`,
in the worktree `/home/bcalmon/Projects/maestro-wt-phase8c`. This is the last round. Judge it
against the contract below, fixed before you start. Confirm that each item of round 2 is
closed:

- F1: `C6` failed sound rounds numbered across the ticket;
- F2: a project set up with an older version got new tickets that failed `C10`;
- F3: `C4` passed an ADR of the ticket missing from the index;
- F4: any earlier `APPROVED` round satisfied the status;
- F5: the default test lint failed `./grid-testing`;
- F6: the RF-08 matrix row and `doctor --help` did not say what the code does;
- F7: parser edges (level-2 finding, `###` inside a finding, indented or multi-line code in
  links, empty result file, names with capitals).

## Acceptance criteria

The contract is these nine. Numbers in brackets are the "Global acceptance criteria" of
`docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`.

1. `maestro ticket init|status|check` and `doctor` do all that [9] says, with the 14
   verifications of `docs/findings/internal/FIND-INT-091-ticket-check-lacks-most-of-the-14-checks.md`,
   each with tests.
2. The checks are right at the edges: no false `OK` on a broken record, no `FAIL` on a sound
   one, and the effect on an existing or adopted ticket is documented.
3. Documents, skills, router and help say what the code does [11, 12].
4. Decisions are in `docs/adr/`, one subject each, with origin and status; findings out of
   scope are in `docs/findings/internal/` [14].
5. Setup, agents, config and hooks [3, 5, 8, 10].
6. Claude-only cleanup and history [1, 2].
7. Delegation discipline and task wiki [4, 6, 7].
8. `npm run verify` is green; tests are real and write nothing into the repository [13].
9. "Phase 9 — Final verification and delivery", items 1 to 4: verify, both end-to-end runs
   logged, final matrix, Phase 1 search.

How to judge, decided by the human: a criterion is `FAIL` or `WARN` only if something it asks
for in so many words is not met, an item F1 to F7 is not closed, or you reproduced a
critical finding. Critical means one of:

- the user's files are lost or overwritten;
- a security or permission failure;
- a wrong `FAIL` or `OK` on records made the way the kit says to make them;
- a broken install or upgrade;
- `npm run verify` is red.

Everything else, improvements and contrived edge cases included, is an observation: report
it, with how bad it is and what you would do, and leave the criterion `PASS`.

Items 5 and 6 of Phase 9 (PR text and final report) are done after this verdict and are not
judged.

## Context

Evidence: `docs/tickets/CLAUDE-KIT-001/e2e-phase9.txt`, `phase1-search-phase9.txt`,
`LOGBOOK.md`, `docs/workflow/`. A `WARN` of `ticket check` about records below delegation
123 is the cut-off of ADR 0030, chosen by the human. `doctor` exiting 1 in this repository
is FIND-INT-044. Installed copies under `.claude/` stay old until `setup` runs, after the
merge.

## Constraints

Read only: no edit, commit, push, comment on GitHub or `maestro setup` on this repository or
worktree. Do not read `AUDIT.md` or files under `delegations/` other than this one (listing
and counting them through `ticket check` is fine). Temporary repositories and files only in
the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`; do not
run `task tmp clean`.

## Verification

`npm run verify`; `node dist/cli.js ticket check` (a `FAIL C11` for step 127 is expected
while you run); try the checks on records you break in a temporary project. A `FAIL C6`
"needs a round with VERDICT: APPROVED" is expected until your verdict is recorded.

## Expected output

A table with the columns `#`, `Criterion`, `Result`, `Evidence`, rows 1 to 9, each result
`PASS`, `WARN` or `FAIL`; then the blocking findings, each with a way to reproduce it; then
the observations; then one last line `VERDICT: APPROVED`, `VERDICT: CHANGES_REQUIRED` or
`VERDICT: ESCALATE_TO_HUMAN`. `APPROVED` with nine `PASS`, whatever the observations.
