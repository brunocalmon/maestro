# 076 — Antagonist result (round 2)

Agent: sonnet, clean session, about 104k tokens, 20 tool uses. Verdict: CHANGES_REQUIRED (2 WARN, 0 FAIL).
The report is relayed below in short; it is the subagent's output, not a decision.

## Grades

| # | Criterion | Grade |
|---|-----------|-------|
| 1 | Requirement completeness | PASS |
| 2 | ADR granularity and precision | PASS |
| 3 | Contract and schema rigor | WARN |
| 4 | Concurrency, idempotency, consistency | PASS |
| 5 | Edge cases and failure modes | WARN |
| 6 | Regression risk and overlaps | PASS |
| 7 | Methodological compliance | PASS (R4 unverified) |
| 8 | Strict testability without mocks | PASS |
| 9 | Traceability and acceptance criteria | PASS |

## Points

1. WARN (3): `**Decision:** approved — go` (a space before the em dash) is refused, while the refusal text and the matrix say "followed by —". Only `approved—` passes.
2. WARN (5): a BOM at the start of `AUDIT.md` hides a heading on line 1 (`readIndex` accepts a BOM, `sections()` does not).
3. WARN (5): malformed JSON or a literal `null` event makes the hook exit 1, so the call goes through with a warning (known fail-open). `Task` as tool name and a namespaced type such as `maestro:executor` are not judged; the matrix lists `plugin:executor` but not `Task`.
4. Extra gaps, none new beyond the known list: the type match is case-sensitive (`Executor` passes); `approved.NOT` passes (same class as `approved, but not yet`).
5. Not verified: R4 (guard-secrets and guard-destructive by command position), because `guard-destructive` refused the agent's last probe. The agent did not work around it.

## Environment

Clone `/tmp/tmp.4DgiR0rp4T`, temporary HOME `/tmp/tmp.7NHa5yKka2`; nothing deleted. Build clean; 177 of 179 test files green; the 5 failures are the known timing-record tests.

## Maestro reproduction

- Point 1: confirmed by reading `APPROVAL` (src/guards/run.ts:208): after `approved` only `$`, one of `, . ; : —`, or `\s+by|on|per` is accepted.
- Point 2: confirmed in `markdownLines`/`sections` (no BOM strip). The effect is narrow: only a plan heading on line 1 is hidden, and the real `AUDIT.md` starts with a title.
- Point 3: the `Task` and namespaced-type cases are already the open item "matcher name is for the live test".
