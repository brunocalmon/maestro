# FIND-INT-006 — Baseline `npm run verify` fails on 2 AC-007 tests (README homepage)

| Field | Value |
| --- | --- |
| ID | FIND-INT-006 |
| Status | fixed (2026-12-06, commit `7e8d821`: the generator and its tests were removed, so the failing tests no longer exist) |
| Target | `tests/setup-readme-homepage.test.ts` (AC-007) and `src/setup/readme.ts`, both removed |
| Evidence | In `docs/tickets/CLAUDE-KIT-001/baseline-verify.txt` (Phase 0, 2026-12-06): `npm run verify` ended with `cycle interrupted: step test failed with code 1`; `Tests 2 failed | 595 passed (597)`. Failures: "does not mention maestro, its package name or its own commands" and "still points to docs/README.md as the index and warns that title/description are pending". The generated README contains `# maestro (\`@brunocalmon/maestro\`)`, instead of the generic placeholder the test expects. |
| Local mitigation | None. Not fixed in Phase 0, which only records findings and does not change code or tests. |
| Definitive fix | Human decision 2026-12-06: fix the test (recommended option). Execution changes `tests/`, so it needs the human's explicit approval of a separate plan. No phase has been assigned to it yet; the plan proposes one, and the human approves it. The fix must be done before the Phase 9 gate. |
| New ticket? | No. The fix stays in CLAUDE-KIT-001 (see `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md` and `LOGBOOK.md`). |
| Before/after merge | Before the Phase 9 gate. Until then the baseline stays red, and that is recorded, not hidden. Overlap: Phases 1 and 8 change the same README and setup area. Proposed, pending the human's approval: commit the test fix on its own before any Phase 1 removal, so the two changes do not mix. |
