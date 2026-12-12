# Step 122 — executor: documentation agrees with D1; record the small findings

Worktree: `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.
Read `delegations/120-antagonist-result.md`.

## Do

1. F2: since step 119, `maestro ticket check` has step D1 (approved plan when there is a
   delegation record; model above the role's default needs a plan row) and `doctor`
   runs the check of the branch's ticket. Make `docs/workflow/spec.md` and
   `docs/workflow/enforcement-matrix.md` say so. Start from
   `grep -n "do not yet\|neither does so yet\|not delivered\|planned check" docs/workflow/spec.md`
   and the matrix rows RF-28 and RF-08; also list the K1-K3 and O1 checks in the matrix.
   Verify every sentence against `src/ticket/check.ts` and `src/doctor/maestro.ts`; do
   not claim more than the code does. The checks of verdicts, briefings, finding
   fields and tests do not exist: keep saying so.
2. Record as findings in `docs/findings/internal/`, in the format of FIND-INT-087, with
   their rows in `docs/tickets/CLAUDE-KIT-001/FINDINGS.md`, checking each in the code:
   - FIND-INT-088: the gaps of D1 and `doctor` (F5 and F6 of the result).
   - FIND-INT-089: skill and router texts say "structure, git and drift" and omit the
     plan and model check (F7; list the files).
   - FIND-INT-090: the CI coverage step (fork pull request, suite runs twice, no report
     on failure).

## Scope

Only those documents and findings. No change in `src/`, `resources/`, `tests/`,
`package.json`, `REQUIREMENTS.md`, `AUDIT.md`, `LOGBOOK.md` or the ADRs. No commit.

## Checks

`npm run build` and `node dist/cli.js ticket check` (no FAIL); the grep above.

## Return

Sentences changed (before and after, short), findings created, checks with results,
what you could not confirm.
