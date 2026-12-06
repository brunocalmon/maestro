---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-06
---

# Findings — CLAUDE-KIT-001

Out-of-scope issues found while working on this ticket. Each finding is also
recorded as a file in `findings/internal/`, following its format.

| ID | Title | Status | Found in |
| --- | --- | --- | --- |
| FIND-INT-006 | Baseline `npm run verify` fails on 2 AC-007 tests of the README homepage | fixed 2026-12-06 by removal (commit `7e8d821`): generator and tests deleted; archived in `findings/archived/` | Phase 0 baseline |
| FIND-INT-007 | No documented branch naming convention in the repository | open. Human decision 2026-12-06: keep the branch and document the convention. Prefix not yet chosen (`ticket.branch_prefix` in Phase 5, `guard-ticket-branch` in Phase 6) | Phase 0 item 1 |
| FIND-INT-008 | `PROJECT.md` counts 5 commands and 7 hooks; the code has 8 commands and 8 hook files | fixed by removal 2026-12-06 (`PROJECT.md` deleted, commit `7e8d821`); archived. Counts recheck in Phases 1 and 8 | Phase 0 item 3 |
| FIND-INT-009 | ADR range in the docs stops at SPEC-0019; the code cites up to SPEC-0025 | open, filed; not fixed. Decide before Phase 3 | Phase 0 item 3 |
| FIND-INT-010 | `.maestro/install.json` records 2.1.34; `package.json` is 2.1.36 | open, filed; not fixed. Handled in Phase 4.4 | Phase 0 item 3 |
| FIND-INT-011 | Question: why `doctor` exits non-zero for an ABSENT subsystem | open, as a question; the code states the intent (SPEC-0025 FR-005) | Phase 0 item 3 |

The files are in `findings/internal/`, one per row above (`FIND-INT-006` to `FIND-INT-011`). Language: the finding files are in English (`en_US`); FIND-INT-006 and FIND-INT-007 were translated before round 3, by the human's decision.

## Out-of-Scope Bug Findings

Fields: type, evidence, new ticket needed?, before/after merge.
