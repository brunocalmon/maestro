# FIND-INT-025 — A repeated `setup` drops fields from `.maestro/install.json`

| Field | Value |
| --- | --- |
| ID | FIND-INT-025 |
| Status | closed 2026-12-07: fixed in delegation 031 (`tests/setup-projects-agents.test.ts`) |
| Target | `src/setup/record.ts` (`readRecord`), `src/setup/run.ts` ("already configured" path) |
| Evidence | Checked 2026-12-07: `readRecord` returns only `target`, `version` and `hooks`; the "already configured" path rewrites the record from it, so other fields such as `skills` are lost. |
| Local mitigation | None. |
| Definitive fix | The rewrite keeps every recorded field. |
| New ticket? | No. Phase 4.4 records agent checksums in this file. |
| Before/after merge | Before the Phase 4 merge. |
