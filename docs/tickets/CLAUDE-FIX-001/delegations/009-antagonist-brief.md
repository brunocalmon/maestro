## Role

antagonist

## Task

Verify the implementation of ticket CLAUDE-FIX-001: the diff `f967d89..HEAD` of the branch `feat/CLAUDE-FIX-001` against the acceptance criteria and ADRs 0032, 0033 and 0034.

This checks fixes to three points: (a) spec, operating guide and `ticket-analyze` must not ask for nine `PASS` and the spec must say the contract is carried unchanged (AC-02); (b) `setup` must list a read-only delivered file as kept and finish (AC-05); (c) tests must check (a) and (b). The last commit holds the fixes: `git show 54c2bf7`. Judge those, and that they break nothing else; the rest of the diff was already examined.

## Acceptance criteria

The contract of this delivery:

| ID | Criterion | How it is verified |
|---|---|---|
| AC-01 | The delivered Antagonist definition states the rule of ADR 0032: contract, critical list, reproduced, `WARN` blocks nothing, `APPROVED` with no `FAIL` | read `resources/agents/antagonist/behavior.md`; test |
| AC-02 | The briefing template tells to carry the contract unchanged and that a `WARN` blocks nothing; so does the verdict rule of `docs/workflow/spec.md` | read both files; test |
| AC-03 | Each of the eleven texts listed below holds both phrases `unmet contract item` and `critical finding`, and the RF-02 row of `docs/workflow/enforcement-matrix.md` says that `setup` replaces unedited files | test that reads the eleven files |
| AC-04 | A never-edited earlier `antagonist/behavior.md` is replaced by `setup` | `tests/agents-seed-refresh.test.ts` |
| AC-05 | A recorded and unedited template, runbook or workflow skill file that differs from the shipped one is replaced, re-recorded and reported, unless AC-06 or AC-07 keeps it or it is a ticket template in the old docs layout, and a second run changes no delivered file and no `templates` or `projections` entry | test with a temporary project |
| AC-05b | With `.agents` linking to `.claude`, a recorded and unedited older workflow skill is replaced, and after two runs neither `setup` nor `doctor` reports it as kept or diverged, by the full path and by the already configured one | test with a temporary project |
| AC-06 | An edited or unrecorded delivered file (as ADR 0033 defines it) that differs, and any differing delivered file behind a symbolic link, is byte for byte unchanged and reported on every run, the already configured one included; the delivery writes nothing in the folder of a workflow skill with a separate projection source and lists that folder as kept on every run. In the old docs layout ticket templates are neither written, replaced nor listed | test with a temporary project |
| AC-07 | No template, runbook or workflow skill file is written outside the project by any part of `setup`, the skill projection included, and none is replaced when a symbolic link is in its path; a recorded projection destination that is a link stays a link | test with a temporary project, one with `docs/` linking outside and one with `.claude` linking outside |
| AC-08 | `ticket check` accepts `APPROVED` with `WARN` and fails it with `FAIL` | `tests/ticket-check-records.test.ts` |
| AC-09 | `npm run verify` passes, with the version bumped | command output |

Judge the nine criteria below only against that contract and ADRs 0032 to 0034. A `FAIL` needs an unmet contract item or a reproduced critical finding (loss or overwrite of the user's files; a security or permission failure; a wrong `FAIL` or `OK` on records made as the kit says; a broken install or upgrade; a failing verification command). "Reproduced" means a command and its output. Anything else is at most a `WARN`, which blocks nothing. A criterion with nothing of the contract to judge is `PASS`, saying so.

| # | Criterion | Result |
|---|---|---|
| 1 | Completeness of requirements | `PASS` · `WARN` · `FAIL` |
| 2 | Granularity and precision of the ADRs (no mixed decisions) | `PASS` · `WARN` · `FAIL` |
| 3 | Rigor of contracts/schemas and real payloads | `PASS` · `WARN` · `FAIL` |
| 4 | Concurrency, idempotency, data consistency | `PASS` · `WARN` · `FAIL` |
| 5 | Edge cases and failure modes | `PASS` · `WARN` · `FAIL` |
| 6 | Regression risk and overlaps | `PASS` · `WARN` · `FAIL` |
| 7 | Methodological conformance (`METHODOLOGY.md`) | `PASS` · `WARN` · `FAIL` |
| 8 | Strict testability without mocks | `PASS` · `WARN` · `FAIL` |
| 9 | Traceability and acceptance criteria | `PASS` · `WARN` · `FAIL` |

## Context

- The diff: `git -C /home/bcalmon/Projects/maestro-wt-fix001 diff f967d89..HEAD`
- `docs/adr/0032-*.md`, `docs/adr/0033-*.md`, `docs/adr/0034-*.md`
- `docs/tickets/CLAUDE-FIX-001/OVERVIEW.md`, `METHODOLOGY.md`

The repository is the directory `/home/bcalmon/Projects/maestro-wt-fix001`.

## Constraints

- Do not edit, commit or record anything in the repository.
- Do not read `delegations/`, `AUDIT.md` or `LOGBOOK.md` of this ticket.
- Never read or print `.env` or any secret.
- Outward actions allowed: none.
- Temporary files (probe projects, logs) go only in the directory printed by the last line of `maestro task tmp new --branch feat/CLAUDE-FIX-001`; never `mktemp -d`.
- Keep it short: reproduce what matters, no style remarks.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-fix001
git status --short
npx vitest run tests/setup-refreshes-delivered.test.ts tests/setup-delivers-templates.test.ts tests/antagonist-rule.test.ts tests/ticket-check-records.test.ts tests/agents-seed-refresh.test.ts
```

`npm run verify` installs and builds in the worktree and is allowed. Run probes of `setup` only on projects inside the temporary directory.

## Expected output

The table of the nine criteria with `PASS`, `WARN` or `FAIL` and short evidence; then `Observations`, or "none"; then one final line `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `APPROVED` when there is no `FAIL`.
