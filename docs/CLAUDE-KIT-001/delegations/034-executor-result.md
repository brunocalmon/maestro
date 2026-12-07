# 034 — executor result

Summary of the executor's report, recorded by maestro.

- Both replacements made; version 2.1.56; only the allowed files changed.
- The executor's `npm run verify` failed: 3 of 503 tests timed out at about 120 s (`approval-documento-json-registro`, `mcp-confinement`, `mcp-tool-full-parity`). It stopped without retrying.
- Maestro re-run on the same tree: exit 0, 159 files, 503 tests, 34 s. The timeouts did not reproduce; their cause is not known.
