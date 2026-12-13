# Result 008 — antagonist, verification of `f967d89..HEAD`

`npm run verify` exited 0 (208 files, 2266 tests).

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | `FAIL` | F1: `spec.md`, `operating-guide.md` and `ticket-analyze/SKILL.md` still require nine `PASS` (AC-02) |
| 2 | Granularity and precision of the ADRs | `PASS` | one decision each |
| 3 | Rigor of contracts, schemas and payloads | `PASS` | `DeliverTemplatesResult` and `ProjectionResult` as the ADRs say |
| 4 | Concurrency, idempotency, data consistency | `PASS` | upgrade probe: the second run changes nothing |
| 5 | Edge cases and failure modes | `FAIL` | F2: `setup` crashes with `EACCES` on a recorded, unedited, read-only file (AC-05) |
| 6 | Regression risk and overlaps | `WARN` | `docs/workflow/ticket-commands.md` still states the old `C6` rule |
| 7 | Methodological conformance | `PASS` | real folders |
| 8 | Strict testability without mocks | `PASS` | only the approval answer is a stand-in |
| 9 | Traceability and acceptance criteria | `FAIL` | F3: no test checks what AC-02 asks |

## Findings

- **F1.** `docs/workflow/spec.md` (approval line near 274, sequence diagram near 600) and its verdict rule, which never says the contract is carried unchanged; `docs/workflow/operating-guide.md` near 414 keeps "`APPROVED` needs nine `PASS`"; `resources/skills/ticket-analyze/SKILL.md` lines 28 and 30.
- **F2.** `chmod 444` on two recorded delivered files, then `setup`: `EACCES ... copyfile` as an uncaught error in `deliverTemplates`; the run stops partway.
- **F3.** `tests/antagonist-rule.test.ts` only looks for two phrases; removing "carried unchanged" or "blocks nothing" leaves it green.

## Observations

- The antagonist behaviour omits that, for a command the Antagonist may not run, the output written into the briefing counts as evidence.
- Pre-existing, not run: `createLayout` writes `README.md` files and folders through a `docs/` link that leaves the project.
- This repository's installed `ticket-analyze` skill keeps the old lines until `setup` runs after the merge.

VERDICT: CHANGES_REQUIRED
