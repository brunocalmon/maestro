# FIND-INT-066: a ticket that predates `maestro ticket` cannot adopt it

- **Status:** fixed 2026-12-09, accepted by the human at the Phase 7 gate (brief 096, `maestro ticket init --adopt`).
- **Found by:** dogfooding `maestro ticket progress set` on CLAUDE-KIT-001 in Phase 7.
- **Evidence:** `progress set` stops at `FAIL P2 PROGRESS.yaml missing; run maestro ticket init`; `ticket init` stops at `FAIL I3 ... already exists`. No command creates `PROGRESS.yaml` for an existing folder. ADR 0027 and the 95 tests did not cover this case.
- **Impact:** every ticket created before the tool, or by hand, is locked out of `progress set`, `status` and a green `check`.
- **Fix:** `ticket init --ticket <id> --adopt` completes an existing folder: creates only what is missing, never overwrites, idempotent.
