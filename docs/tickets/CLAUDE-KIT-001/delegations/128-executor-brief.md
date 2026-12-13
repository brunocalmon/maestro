# Step 128 — executor: the round count of `C6` and two outdated documents

## Role

executor

## Task

In the worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`:

1. B1. `checkRounds` in `src/ticket/record-checks.ts` counts the rounds of a delivery over the
   whole ticket, so sound rounds fail once a delivery recurs (`split_prs`, a reopened
   analysis). New rule, approved by the human: the 3-round limit counts the rounds of a
   delivery since its last approved round. A sound round that ends `VERDICT: APPROVED`
   restarts the round numbers, the cited antagonist delegations and the escalation of that
   delivery. An `APPROVED` round that is not sound restarts nothing.
2. Say that rule wherever the old one is written: `docs/adr/0030-*.md` (under its existing
   headings, noting the human approved the change on 2026-12-13),
   `docs/workflow/ticket-commands.md`, `spec.md` and `enforcement-matrix.md`,
   `resources/skills/delegate/`, `resources/skills/ticket-verify/SKILL.md` and
   `resources/templates/AUDIT.md`. Search for other places.
3. B2. `docs/workflow/operating-guide.md` (near line 424) and the RF-10 row of
   `docs/workflow/enforcement-matrix.md` say nothing checks the number of rounds or the
   briefing. Say what `C6` and `C11` to `C13` judge, and that nothing proves who gave a
   verdict. Search for other sentences that deny an existing check.
4. Bring the status of `docs/findings/internal/FIND-INT-091-*.md` up to date: the 14 checks
   are delivered; it closes when the branch is merged.
5. Bump the version to 2.1.118 and update the checksum, as the earlier bumps of this branch
   did. Then repeat both end-to-end runs recorded in
   `docs/tickets/CLAUDE-KIT-001/e2e-phase9.txt` with the new build and append the results
   there.

## Acceptance criteria

1. Four `## Round N — verification` rounds, each sound and `APPROVED`, pass `C6`.
2. An analysis that goes `CHANGES_REQUIRED`, `APPROVED`, `CHANGES_REQUIRED`, `APPROVED` passes.
3. Four rounds in a row without approval and without an escalation still fail, also after an
   earlier approval, and an unsound `APPROVED` restarts nothing.
4. A test for each of 1 to 3, seen failing before the change where the old code fails it.
5. Items 2 to 5 of the task are done; `npm run verify` is green.

## Context

Finding and reproduction: `delegations/127-antagonist-result.md` in the ticket folder
`docs/tickets/CLAUDE-KIT-001/`. Records below delegation 123 give `WARN` (ADR 0030).

## Constraints

Only this scope; no other change to the checks. No commit, push, GitHub comment or
`maestro setup` on this repository. Tests and end-to-end runs write only under temporary
directories; yours is printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`,
and do not run `task tmp clean`. Records must not cite files outside the repository as
evidence. No mention of AI in any text.

## Verification

`npm run verify`; `node scripts/check-version-checksum.mjs`; `node dist/cli.js ticket check`
(a `FAIL C11` for step 128 is expected while you run, and `FAIL C6` "needs a round with
VERDICT: APPROVED" until the last round).

## Expected output

The files changed, the tests with what failed before and passes after, the commands run with
their results, and anything left undone or noticed out of scope.
