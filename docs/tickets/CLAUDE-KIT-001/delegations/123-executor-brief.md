# Step 123 — executor: record checks of `ticket check`, and the cut-off

## Role

executor

## Task

Worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.
Add to `maestro ticket check` the checks below, test first.

- Check 6, `AUDIT.md`: each `## Round N` section has a table of 9 criteria, each with a
  valid value (find the values in `resources/agents/antagonist/behavior.md`);
  `VERDICT: APPROVED` only with 9 `PASS`; a round above 3 of a delivery only after an
  `ESCALATE_TO_HUMAN`, taking the numbering of `delegations/` into account; a ticket
  with `status` `APPROVED`, `IMPLEMENTING`, `VERIFYING` or `DONE` has at least one
  `VERDICT: APPROVED`. Honour `workflow.antagonist.mandatory: false`.
- Check 11: every `delegations/NNN-<role>-brief.md` has its `NNN-<role>-result.md`.
- Check 12: every brief has these sections, in this order: Role, Task, Acceptance
  criteria, Context, Constraints, Verification, Expected output.
- Check 13: every `NNN-antagonist-result.md` has the 9-criteria table and a `VERDICT:` line.
- Check 14 (complete `D1`): the orchestration plan has the columns Agent, Task,
  Stipulated context, Chosen model, Recommended model, Justification, a date and the
  human's approval before the first delegation. Judge only what files or git show; say
  what cannot be judged.
- Cut-off (decided by the human): front matter of the ticket's `INDEX.md`,
  `checks_from: <N>`. For checks 6 and 11 to 14, a record of a delegation numbered below
  N is `WARN` where it would be `FAIL`; from N on, and in a ticket without the key, it is
  `FAIL`. A round is old only when its heading cites a delegation below N. An invalid
  value is a `WARN` and everything is judged strictly. Set `checks_from: 123` in this
  ticket's `INDEX.md`. Keep the `D1` behaviour of ADR 0029 for tickets without the key.
- ADR `docs/adr/0030-...md` in the format of 0029, status ACCEPTED, its origin
  `docs/discussions/2026-12-12-record-checks-severity.md`. Separate what the human
  accepted (that discussion) from details settled while implementing. Add its rows to
  `docs/adr/README.md` and the ticket's `adr/000-index.md`.

## Acceptance criteria

- Each check has tests that pass and fail for it, seen failing before the code.
- A ticket just made by `ticket init` has no new `FAIL` or `WARN`.
- `npm run verify` exits 0.
- `node dist/cli.js ticket check` in this worktree has no `FAIL`. Old records give few,
  readable lines (group them: one line per check and file at most, or one count).
- Templates under `resources/templates/` produce records that the checks accept.

## Context

`docs/findings/internal/FIND-INT-091-ticket-check-lacks-most-of-the-14-checks.md`,
`src/ticket/check.ts`, `src/guards/ticket-state.ts`, `docs/workflow/spec.md` sections
5.4 and 5.10, `docs/adr/0029-ticket-check-judges-plan-and-model.md`. A change in `src/`
or `resources/` needs the version bump that `scripts/check-version-checksum.mjs` asks for.

## Constraints

Only these checks: checks 1 to 5 and 7 to 10 are another step. Do not rewrite old
records to make them pass. No commit, no push, no `maestro setup` on this repository,
no change to `REQUIREMENTS.md`, `AUDIT.md` or `LOGBOOK.md`. Temporary files only in the
directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`.

## Verification

`npm run verify`; `node dist/cli.js ticket check`.

## Expected output

Files changed; tests added and their state before and after; output of `ticket check`
here; every choice you made that the text above does not settle; what you could not do.
