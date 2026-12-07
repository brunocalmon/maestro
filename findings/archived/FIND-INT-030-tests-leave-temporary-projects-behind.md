# FIND-INT-030 — The test suite leaves temporary projects behind

| Field | Value |
| --- | --- |
| ID | FIND-INT-030 |
| Status | fixed |
| Target | `tests/aprovacao-fixtures.ts` (`project()`) and the tests that call it |
| Evidence | 2026-12-07: one `npm run verify` left 80 `/tmp/crs-ap-*` directories, 279 MB, one of them with a `.venv-crg`. The runs of one session filled the 7.5 GB `/tmp` (1784 directories) and `npm run verify` failed with `No space left on device`. |
| Local mitigation | None needed. |
| Definitive fix | `tests/global-setup.ts` gives each run its own `TMPDIR` and removes it, with Vitest's own temporary directory, when the run ends; the test that creates a real `.venv-crg` is kept, and its files go with the run. |
| New ticket? | No. |
| Before/after merge | After. |
