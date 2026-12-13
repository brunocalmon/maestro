# FIND-INT-091 — `ticket check` lacks most of the 14 checks of criterion 9

Found on 2026-12-12, when the human asked for criterion 9 to be implemented as
written. The list is translated from the task prompt, which is not in the
repository. State read in `src/ticket/check.ts` at afd79ed.

| # | Check of the task prompt | Today |
| --- | --- | --- |
| 1 | All pages and `adr/000-index.md` present | Partial: `T2`, four files |
| 2 | Front matter of `INDEX.md` valid, `status` coherent with the state machine | Partial: `T1`, ticket and mode |
| 3 | Relative links of `INDEX.md` resolve | Missing |
| 4 | ADR index lists exactly the ticket's ADRs, each with a valid status | Missing |
| 5 | Each finding of `FINDINGS.md` has the fields of the contract | Missing |
| 6 | Each round of `AUDIT.md` has the 9 criteria; `APPROVED` only with 9 `PASS`; at most 3 rounds before escalation; `status` from `APPROVED` on needs an approved verdict | Missing |
| 7 | `LOGBOOK.md` is append-only against `HEAD` | Missing |
| 8 | Test lint: forbidden patterns in the configured paths fail | Missing; the config keys exist |
| 9 | Changed files outside the scope of `OVERVIEW.md` warn | Missing |
| 10 | Every page of the ticket folder is listed in `INDEX.md` | Missing |
| 11 | Every delegation brief has its result | Missing |
| 12 | Every brief has the 7 sections, in order | Missing |
| 13 | Every antagonist result has the 9 criteria and a `VERDICT:` line | Missing |
| 14 | Approved orchestration plan before the first delegation; model above default needs approval | Partial: `D1` |

The prompt also asks for read-only MCP tools `ticket_status` and `ticket_check`;
`src/mcp/` has neither. Criterion 9 does not name them.

Records of CLAUDE-KIT-001 made before these checks would not pass them: of 115
briefs, 84 have the 7 sections in order and 13 have no result file; of 24
antagonist results, 15 have a `VERDICT:` line.

## Status

2026-12-12: the table above is the state before the work. Checks 6 and 11 to 14
were implemented in step 123, checks 1 to 5 and 7 to 10 in step 124
([ADR 0030](../../adr/0030-ticket-check-judges-records-with-a-cut-off.md) and
[ADR 0031](../../adr/0031-ticket-check-judges-the-wiki-and-the-repository.md)).

2026-12-13: the 14 checks are delivered on the ticket's branch. This finding closes
when that branch is merged. The MCP tools `ticket_status` and `ticket_check` are
still not there.

Fixed: merged in PR 13 (`9217b8c`). The two MCP tools are outside criterion 9 and are
not tracked here.
