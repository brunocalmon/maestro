# FIND-INT-063 — Nothing checks what lives outside the repository

| Field | Value |
| --- | --- |
| ID | FIND-INT-063 |
| Status | fixed, accepted by the human at the Phase 8 gate on 2026-12-12 |
| Target | the `delegate` skill briefing template (`resources/skills/`), the workflow rules, a possible guard or `ticket check` rule |
| Evidence | 2026-12-09, reported by the human. In Phase 6 the maestro wrote a draft of a future issue and several probes to the session scratchpad, and the briefings told executors and the antagonist to use `mktemp -d` for logs and clones. The leftovers could not be removed by the agent (`guard-destructive` refuses a recursive delete), and the draft would have been lost on a reboot. |
| Local mitigation | Working agreement 15 in `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`: truth stays in the repository, `/tmp` is for what may be lost. The draft was moved into the ticket folder. |
| Definitive fix | Decided by the human on 2026-12-09: option "rule in ticket check". Built in Phase 8: step O1 of `maestro ticket check` (`src/ticket/check.ts`) reads the `*.md`, `*.yaml` and `*.yml` files of the ticket folder and of its `delegations/`, and emits one `WARN O1 <file>:<line>` per file whose first offending line holds `/tmp/`, `/var/tmp/`, `~/`, a `/scratchpad` path or `mktemp`; a line that says logs, clones or command output, or names `maestro task tmp`, is not flagged; a line that forbids or instructs (never, do not, don't, must not, no, without), a bare `mktemp -d` and `~/` followed by a dot (a configuration directory) are not flagged either (tuned 2026-12-09, version 2.1.103); a fenced block is flagged like any line; never a FAIL; an unreadable file gives `WARN O1 not checked`. The rule "truth stays in the repository; `/tmp` and the scratchpad hold only what may be lost" is also in the briefing template, the `delegate` and `ticket-verify` skills, `behavior.md` and the router rules block. Version 2.1.101, tuned in 2.1.103. Limit: other absolute paths outside the repository (for example a sibling worktree) are not flagged, because records cite them legitimately; `docs/findings/` of the repository is not scanned. |
| New ticket? | No: done in Phase 8 of CLAUDE-KIT-001. |
| Before/after merge | After: changing the shipped templates now would change what was reviewed. |
