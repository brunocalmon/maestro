# 077 — Executor result

Agent: sonnet, about 45k tokens. Fixed the two WARN of round 2 (076) and documented the rest.

- `src/guards/run.ts`: `APPROVAL` accepts `\s*—` after `approved`; wording updated. `src/guards/ticket-state.ts`: `markdownLines` strips a leading BOM.
- Tests (real git worktrees): pass `approved — go`, `approved—go`, `Approved — go`, `approved  —  go`; refuse `approved -- go`, `approved - go`, `approved -not`; BOM on line 1 allowed and refused as the plan says.
- Docs (matrix, spec, ADR 0024) agree; the matrix lists `Task`, namespaced type, other letter case, `approved.NOT` and malformed JSON or `null`.
- `npm run verify` stopped at the version checksum (brief forbids a bump); maestro bumped to 2.1.85 and ran it: exit 0, 179 files, 1584 tests.
- Leftover logs: `/tmp/tmp.AJDpLHYfKW`.
