# Step 121 — executor result

- `.github/workflows/ci.yml`: the coverage step runs without a pipe and writes
  `json-summary`; a new "Report coverage" step writes the totals to the job summary and,
  on a pull request, creates or updates one comment found by the marker
  `<!-- maestro-coverage -->` and the author `github-actions[bot]`.
- `tests/rename-ci-workflow.test.ts`: five new tests run the script against stubs.
- Maestro check: diff read, the test file green (8 of 8). Committed alone and pushed.
- Not changed: the suite still runs twice; no report is posted when tests fail; a pull
  request from a fork has a read-only token and the comment step would fail there.
