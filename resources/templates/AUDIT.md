# Audit

> **Agent:** this page belongs to the Maestro. The Antagonist is read-only: it returns the verdict and the Maestro records it here.

## Orchestration plan

> Present it to the human **before any delegation** and delegate only after approval. One approval per task; ask again only if the plan changes model or cost.

| Agent | Task | Stipulated context | Chosen model | Recommended model | Justification |
|---|---|---|---|---|---|
| <executor / antagonist> | <task> | <what the briefing delivers> | <cheapest model that can handle it> | <model> | <why> |

**Date:** <YYYY-MM-DD>
**Decision:** <approved / not approved, by the human>

## Round <N> — <analysis | implementation | verification>

> One section per round, at most 3 rounds per delivery since its last approved round; then escalate to the human.
> Numbers run on across the ticket. Name a delivery the same in all its rounds: the words after the number, up to a `:` or a `(`.
> `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`.
>
> `gh pr ready` reads the verification round: head it exactly `## Round <N> — verification` (a number for `<N>`) and make `VERDICT: APPROVED`, with nothing after it in the section, its last line when approved.
> The criteria below are the default set for analysis/Wiki deliveries. For implementation or E2E verification, use the set of 9 declared in that briefing's `Acceptance criteria`.

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | <PASS / WARN / FAIL> | <evidence> |
| 2 | Granularity and precision of the ADRs (no mixed decisions) | <PASS / WARN / FAIL> | <evidence> |
| 3 | Rigor of contracts/schemas and real payloads | <PASS / WARN / FAIL> | <evidence> |
| 4 | Concurrency, idempotency, data consistency | <PASS / WARN / FAIL> | <evidence> |
| 5 | Edge cases and failure modes | <PASS / WARN / FAIL> | <evidence> |
| 6 | Regression risk and overlaps | <PASS / WARN / FAIL> | <evidence> |
| 7 | Methodological conformance (`METHODOLOGY.md`) | <PASS / WARN / FAIL> | <evidence> |
| 8 | Strict testability without mocks | <PASS / WARN / FAIL> | <evidence> |
| 9 | Traceability and acceptance criteria | <PASS / WARN / FAIL> | <evidence> |

VERDICT: <APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN>

## Skips and overrides

> Only for an optional Antagonist: record each skip, or each verdict the human overrode, with its reason.
> In "Skip or override", start with `skip` or `override` and then the delivery (`analysis`, `implementation` or `verification`). In `full` mode with an optional Antagonist, `gh pr ready` accepts, in place of an approved verification round, a row starting `skip verification` or `override verification` with its reason filled.

| Date | Skip or override | Reason |
|---|---|---|
| <YYYY-MM-DD> | <...> | <...> |
