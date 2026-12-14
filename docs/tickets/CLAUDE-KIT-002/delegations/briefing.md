<!-- Copy to NNN-<role>-brief.md, fill every <...> placeholder and delete the comments.
     The reader knows nothing beyond this briefing and the files it points to.
     Do not mention the other agent or its reasoning. -->

## Role

<executor | antagonist>

## Task

<what to do, technical and structured>

## Acceptance criteria

<!-- Executor: binary criteria. -->

- <criterion>

<!-- Antagonist: keep this part, remove it for the executor. Default set for analysis/Wiki deliveries;
     for implementation or E2E verification, declare another set of 9 criteria here. -->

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

<!-- Antagonist: point only to the artifact. It does not read delegations/NNN-executor-* or AUDIT.md. -->

- <file or ADR>: <the essentials inline>

## Constraints

- <scope, allowed and forbidden files, what not to do>
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): <list, or none>
- Temporary files (clones, logs, probes): only in the directory printed by `maestro task tmp new --branch <branch>` (its last line; the tool computes the label, never build it by hand); never `mktemp -d`. The maestro runs `maestro task tmp clean` after the result is recorded.
- Truth stays in the repository: decisions, drafts, evidence and probes that justify a verdict go in the repository (ticket folder, `<docs.root>/findings/{internal,external,archived}/`, `tests/`), never only in `/tmp` or the scratchpad, which hold only what may be lost. `maestro ticket check` reports a record that cites them as WARN O1.
<!-- Antagonist: read-only; it writes nothing to disk. -->

## Verification

<!-- Antagonist: only commands that do not modify the repository. -->

```bash
<command>
```

## Expected output

<exact format of the return>

<!-- Antagonist: one verdict per criterion, each with evidence; the table of the 9 criteria and the final line
     `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. FAIL only for an unmet contract item (the acceptance criteria above,
     carried unchanged in every round) or a reproduced critical finding; WARN is a suggestion that blocks
     nothing. APPROVED with no FAIL;
     CHANGES_REQUIRED only with a FAIL, listing the items. ESCALATE_TO_HUMAN when a criterion depends on a decision
     only the human can make. -->
