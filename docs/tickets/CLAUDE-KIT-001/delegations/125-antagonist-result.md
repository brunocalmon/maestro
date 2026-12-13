# Step 125 — antagonist result

Round 2 of at most 3, `feat/CLAUDE-KIT-001` against `origin/main`. Summary written by the
maestro from the report. Reproductions used a temporary project made with `setup` and
`ticket init T-1 --mode local`; a fresh ticket there gives 29 `OK`, 1 `WARN`, 0 `FAIL`.

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Criterion 9, the 14 checks with tests | FAIL | All exist with tests. `C4` passes vacuously (F3); `C6` accepts a superseded approval (F4) |
| 2 | Checks right at the edges; effect on existing tickets documented | FAIL | False `FAIL` on sound records (F1, F2, F5), false `OK` on broken ones (F3, F4) |
| 3 | Documents, skills, router and help say what the code does | FAIL | Delegate skill contradicts `C6` (F1); RF-08 row and `doctor --help` (F6) |
| 4 | Decisions in `docs/adr/`, one subject each; findings recorded | WARN | ADR 0030 holds two subjects; its extension was not put to the human |
| 5 | Setup, agents, config and hooks | PASS | `verify` and hook tests green; `setup` in an empty project works |
| 6 | Claude-only cleanup and history | PASS | Phase 1 search repeated: 59 lines, no unjustified hit |
| 7 | Delegation discipline and task wiki | PASS | Only `FAIL` is the expected `C11` of step 125 |
| 8 | `npm run verify` green; tests real | PASS | 206 files, 2218 tests; tree clean afterwards |
| 9 | Phase 9, items 1 to 4 | WARN | Matrix not final (F6); the upgrade path was never run (F2) |

## Findings

- **F1 (high).** `C6` starts a delivery only at `Round 1`, while the delegate skill numbers
  rounds across the ticket. Rounds 1 to 4 with running numbers, all sound, give a `FAIL`
  "beyond 3 rounds".
- **F2 (high).** `setup` never rewrites a delivered template, so a project set up before
  2.1.116 keeps an `INDEX.md` without the `NEXT-SESSION.md` link and every new ticket
  fails `C10`. This repository is affected. Reproduce: copy the installed
  `docs/tickets/_template/INDEX.md` into the temporary project, `ticket init`, `ticket check`.
- **F3 (high).** `C4` requires a row only for an ADR with `ticket: <id>` in its front
  matter; the ADR template has no front matter. A template-made ADR left out of the index
  gives `OK C4`.
- **F4 (medium).** Any earlier `APPROVED` round satisfies `status: DONE`, even when later
  rounds end in `ESCALATE_TO_HUMAN`.
- **F5 (medium).** The default test lint pattern `id-test` is unanchored: an import of
  `./grid-testing` gives `FAIL C8`.
- **F6 (medium).** `enforcement-matrix.md` RF-08 is stale; `doctor --help` does not say that
  it runs the ticket check and can exit 1 for it.
- **F7 (low).** `## F-01` findings are not seen; a `###` subheading inside a finding is
  judged as a finding; a link in an indented code block or multi-line code span fails `C3`;
  an empty result satisfies `C11`; `002-Executor-brief.md` is silently not judged.

The PR text must state the effect on existing installs and tickets, the missing MCP tools,
the open findings (044, 086, 091, 092) and the ADR details not put to the human.

VERDICT: CHANGES_REQUIRED
