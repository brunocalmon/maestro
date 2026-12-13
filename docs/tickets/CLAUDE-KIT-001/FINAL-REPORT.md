# Final report — CLAUDE-KIT-001

Date: 2026-12-13. Version 2.1.118, branch `feat/CLAUDE-KIT-001`, PR 13, merged into `main` as `9217b8c`.

## Delivered

A Claude-only workflow kit: `setup`, `doctor`, the maestro, executor and antagonist agents,
guard hooks, ticket commands (`init`, `status`, `check`), the task life cycle
(`task open|close|tmp`), documentation commands and the operating guide
(`docs/workflow/operating-guide.md`). Decisions are in `docs/adr/`.

## Verdict

`APPROVED`, round 4 of the Phase 9 verification (`delegations/129-antagonist-result.md`).

| Round | Delegation | Verdict |
|---|---|---|
| 1 | 120 | `REJECTED` |
| 2 | 125 | `CHANGES_REQUIRED` |
| 3 | 127 | `CHANGES_REQUIRED`, escalated to the human |
| 4 | 129, limited to two points, authorised by the human | `APPROVED` |

Round 4 judged the diff of the last fix; the other criteria stand on round 3. The verdicts
of all phases are in [AUDIT.md](AUDIT.md).

## Evidence

- `npm run verify`: 206 files, 2239 tests passed.
- `maestro ticket check` on this ticket: 25 OK, 5 WARN, 0 FAIL. The warnings are older records
  (below `checks_from: 123`, ADR 0030) and one finding without an evidence field.
- End-to-end runs, empty and existing project: [e2e-phase9.txt](e2e-phase9.txt).
- Phase 1 search: [phase1-search-phase9.txt](phase1-search-phase9.txt).

## Effect on existing projects and tickets

- A ticket made before these checks, or adopted, can fail `C1` and `C10` until its pages
  exist and `INDEX.md` lists them.
- Old records warn instead of failing only when `INDEX.md` has `checks_from`.
- A project already configured keeps its old hooks fallback block (FIND-INT-044) and its old
  templates; `setup` rewrites neither.

## Not done or not proven

- The MCP tools `ticket_status` and `ticket_check` of the task prompt do not exist
  (FIND-INT-091). Criterion 9 does not name them.
- Open findings are in `docs/findings/internal/`; among them 044 and 092. FIND-INT-086 and
  091 are delivered and close with the merge.
- The repeated existing-project run did not have the `docs/notes/` folder of the first one.
- Observations of rounds 3 and 4: `C6` fails during a fix cycle while `IMPLEMENTING`; a `###`
  heading inside a finding splits it; short forms of the old round limit remain.
- The extension of ADR 0030 settled during implementation was not put to the human.
- Nothing proves who gave a verdict: `ticket check` reads the record.
- Not run: clone from GitHub with `npm ci`, `npm link`, Windows, macOS, an interactive
  `setup` prompt, the Sentinel scheduling.

## After the merge

Build and run `maestro setup` from the main checkout, review the skills diff (FIND-INT-081,
082) and check the guards in a live session.

## Result of the post-merge steps (2026-12-13)

- Updated `main`: build and `npm run verify` green, 206 files, 2239 tests.
- `setup` run from the main checkout; its changes to tracked files are uncommitted there.
- Guards probed with sample events: six behaved as expected; `guard-push` allows in mode
  `full` by design. No live agent session was driven.
- No Sentinel: the kit has no STG or PROD deploy to watch.
- Still open: FIND-INT-081, 082 and 093.
