## Role

antagonist

## Task

Audit three proposed decisions and the acceptance criteria of ticket CLAUDE-FIX-001, before any code: ADR 0032 (what may reject a delivery) ADR 0033 (when `setup` replaces a delivered file) and ADR 0034 (where the skill projection writes). ADR 0034 was split out of ADR 0033: read C1, C4 and C5 as covering it too.

## Acceptance criteria

The contract of this delivery, written before the audit:

- C1. Each ADR holds one decision, in one verifiable sentence.
- C2. ADR 0032 keeps the nine criteria and `APPROVED` only with nine `PASS`, and needs no change in `src/ticket/`.
- C3. ADR 0032 defines the contract, the critical findings and "reproduced" so that two readers would judge the same remark alike.
- C4. ADR 0033 never replaces a file the person edited, one without a record, or one behind a symbolic link.
- C5. The claims of both ADRs about the present code are true.
- C6. Each acceptance criterion AC-01 to AC-09 is binary and can be verified as written.

Judge each of the nine criteria below **only against that contract**. A criterion is `WARN` or `FAIL` only for an unmet contract item or for a reproduced critical finding: loss or overwrite of the user's files; a security or permission failure; a wrong `FAIL` or `OK` on records made as the kit says; a broken install or upgrade; a failing verification command. "Reproduced" means a command and its output or, when nothing can run yet, a concrete scenario with the file and line that lead to it. Every other remark goes to the list of observations and lowers no criterion. A criterion with nothing of the contract to judge is `PASS`, saying so.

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

- `docs/adr/0032-antagonist-judges-against-a-contract.md`
- `docs/adr/0033-setup-refreshes-unedited-templates.md`
- `docs/adr/0034-skill-projection-writes-like-the-delivery.md`
- `docs/tickets/CLAUDE-FIX-001/OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `METHODOLOGY.md`
- The code they speak of: `src/setup/templates.ts`, `src/setup/run.ts`, `src/setup/layout.ts`, `src/skills/project.ts`, `src/agents/seed.ts`, `src/agents/delivered.ts`, `src/ticket/record-checks.ts`, `resources/`

The repository is the directory `/home/bcalmon/Projects/maestro-wt-fix001`.

## Constraints

- Read-only: you write no file, commit nothing and record nothing.
- Do not read `delegations/`, `AUDIT.md` or `LOGBOOK.md` of this ticket.
- Never read or print `.env` or any secret.
- Outward actions allowed: none.
- You create no temporary file. If a check would modify the repository, do not run it and say it was not checked.

## Verification

```bash
git -C /home/bcalmon/Projects/maestro-wt-fix001 status --short
grep -rn -E "APPROVED|WARN" /home/bcalmon/Projects/maestro-wt-fix001/resources
```

## Expected output

The table of the nine criteria with `PASS`, `WARN` or `FAIL` and evidence (file and line, or command and output); then `Observations` as a list, or "none"; then one final line `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `APPROVED` only with nine `PASS`; with `CHANGES_REQUIRED`, list the items to change.
