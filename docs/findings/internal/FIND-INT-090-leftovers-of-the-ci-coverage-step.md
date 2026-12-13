# FIND-INT-090 — Leftovers of the CI coverage step

| Field | Value |
| --- | --- |
| ID | FIND-INT-090 |
| Status | open, priority low; not reproduced on CI |
| Target | `.github/workflows/ci.yml` (job `test`) |
| Evidence | 2026-12-12, review 120 (F8), checked in step 122 by reading the files, with no CI run. (1) On a pull request from a fork GitHub gives a read-only token, whatever `permissions` asks, so creating or updating the coverage comment in `Report coverage` is expected to fail the job. (2) The suite runs twice: `npm run verify` runs `vitest run` (`scripts/cycle.mjs`), then `Test with coverage` runs it again. (3) `Report coverage` has no `if:`, and `vitest.config.ts` does not set `coverage.reportOnFailure` (default `false`), so a failing run publishes no report. |
| Local mitigation | None needed for branches of this repository when the tests pass. |
| Definitive fix | Skip the comment on a fork pull request; run the suite once, with coverage, keeping the timing record of `scripts/cycle.mjs`; report on failure if wanted. |
| New ticket? | No: ticket 2. |
| Before/after merge | After. |
