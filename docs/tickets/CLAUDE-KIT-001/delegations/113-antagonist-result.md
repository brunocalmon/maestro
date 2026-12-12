# 113 — antagonist result on steps 109 to 112

Verdict: **CHANGES_REQUIRED**. 1 FAIL, 8 WARN. F1 was confirmed by the orchestrator by reading the template and `checkOrigins`.

| ID | Severity | Finding | How |
| --- | --- | --- | --- |
| F1 | FAIL | K1 and K2 (`src/ticket/check.ts`) select ADRs by `ticket:` in the front matter, which the delivered ADR template, skills and rules never ask for. In a new project K1 never fires and K2 warns although an ADR cites the RFC. | ran |
| F2 | WARN | K1 false OK: a path in an HTML comment or a code fence, or to a missing file, counts as origin; an ADR with CRLF front matter is silently skipped. | ran |
| F3 | WARN | L3 checks every entry of an append-only file, so a later move or rename of a listed file warns forever. | ran |
| F4 | WARN | `Records: nothing`, `n/a`, `pending` satisfy L2 and `stop-logbook`. A `##` subheading inside an entry hides the line below it. | ran |
| F5 | WARN | `docs migrate` resume refuses a mode-only change on a rewritten markdown file, with a wrong message; ADR 0028 says modes are not compared. | ran |
| F6 | WARN | `docs migrate` resume prints false `WARN M6` for links already rewritten. Not introduced by steps 109 to 112. | ran |
| F7 | WARN | On a skill name clash the plan shows `--skill *` while the command lists names, against the comment in `src/skills/install.ts`. | read |
| F8 | WARN | CI checks out at depth 1, so the history test of `src/agents/delivered.ts` never runs there. | read |
| F9 | WARN | ADR 0028 does not mention `adr_origin_from`, puts the PRD before `ticket-init` although the skill creates it during it, and lists issue both as verified and as only stated. | read |

No defect found: `setup` refusal, the alias not taking an e-mail, the agent refresh never overwriting an edited file, `compatibility.md`, `docs new` and `docs status`, commit messages.

Not checked: the real skills installer, a `setup` that writes, `task open`/`close`, `docs migrate` on this repository, the MCP server end to end.
