# Step 125 — antagonist: round 2 of the final verification of Phase 9

## Role

antagonist

## Task

Judge the delivery of `CLAUDE-KIT-001`: branch `feat/CLAUDE-KIT-001` against `origin/main`,
in the worktree `/home/bcalmon/Projects/maestro-wt-phase8c`. This is round 2 of at most 3.
Round 1 rejected it for these reasons; confirm each one against the artifact:

- global criterion 9 asks for 14 verifications and most did not exist;
- `docs/workflow/spec.md` and `enforcement-matrix.md` denied what the check and `doctor` did;
- ADR 0029 was `PROPOSED` and cited no origin;
- records and evidence were behind (end-to-end runs, search, FIND-INT-086, `NEXT-SESSION.md`).

Look hardest at what is new: `src/ticket/record-checks.ts`, `src/ticket/wiki-checks.ts`,
`src/ticket/glob.ts`, ADR 0029 and 0030.

## Acceptance criteria

This is a delivery of implementation and E2E: answer these nine instead of the ones in your
profile. Numbers in brackets are the "Global acceptance criteria" of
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

Items 5 and 6 of Phase 9 (PR text and final report) are done after this verdict and are not
judged; name what they still need after the table.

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

`npm run verify`; `node dist/cli.js ticket check` (a `FAIL C11` for step 125 is expected
while you run); try the checks on records you break in a temporary project.

## Expected output

A table with the columns `#`, `Criterion`, `Result`, `Evidence`, rows 1 to 9, each result
`PASS`, `WARN` or `FAIL`; then the findings by severity, each with a way to reproduce it; then
one last line `VERDICT: APPROVED`, `VERDICT: CHANGES_REQUIRED` or `VERDICT: ESCALATE_TO_HUMAN`.
`APPROVED` only with nine `PASS`.
