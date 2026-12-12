# Step 123 — executor result

Consolidated by the maestro from the executor's report.

- Steps `C6`, `C11` to `C14` and `C0` (invalid `checks_from`) in `src/ticket/record-checks.ts`; cut-off
  `checks_from: 123` in the ticket's `INDEX.md`; ADR 0030; version 2.1.115.
- 50 new tests in `tests/ticket-check-records.test.ts`, 48 seen failing before the code; `npm run verify`
  exit 0, 2189 tests. The shared fixture now seeds a `DRAFT` ticket, because check 6 rejects an
  `IMPLEMENTING` one with no verdict.
- `ticket check` before this file: one `FAIL` (this delegation had no result), `WARN` for older records.
- Choices not settled by the brief are listed in ADR 0030. Limits: a delivery that restarts at `Round 1`
  gets around the three-round limit; a delegation in progress fails check 11 until its result is recorded.
- Left open: the text of `ticket-verify`, spec section 5.10 and FIND-INT-091 (step 124).
