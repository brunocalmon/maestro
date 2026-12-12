---
ticket: CLAUDE-KIT-001
mode: full
updated: 2026-12-12
---

# Next session — CLAUDE-KIT-001, phase 8c

The maestro writes the prompt for the next session between the two markers
below, as plain text, and replaces the whole block each time. `maestro ticket
status` copies it verbatim.

<!-- maestro:next-session:begin -->
CLAUDE-KIT-001, Phase 8 gate (phase 8c is delivered). Worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`, from `main` at `fffdcca`, version 2.1.112, never pushed. Start as `cd /home/bcalmon/Projects/maestro-wt-phase8c && claude --agent maestro`, then `npm install && npm run build`, `node dist/cli.js ticket status`, `node dist/cli.js ticket check`, `node dist/cli.js doctor`.
State: steps 108 to 116 done (`LOGBOOK.md`, `delegations/`); `npm run verify` green with 2102 tests; `ticket check` 15 OK, 0 WARN. Step 116 was checked by the maestro only (the two FAIL of review 115 reproduced), by the human's choice.
To do, in order: (1) open findings: set the status of those 8c closed or changed (035, 071 text refresh, 073 name clash, 075) and move closed ones to `docs/findings/archived/`; (2) Phase 8 gate: the human accepts ADR 0028 and FIND-INT-062, 063, 068; rerun `maestro setup` on this repository (it refreshes the maestro's `behavior.md` and `description.md`, and FIND-INT-077 asks for a gate rule about it), then check the guards in a live session; (3) Phase 9; (4) manual consolidation of this ticket (disposition table, state documents, antagonist), then close. Ticket 1 stays open.
Not verified: the `fetch-depth: 0` in CI (only runs after a push), the alias prompt end to end, the real skills installer with a name clash.
Present a plan and wait for approval before delegating or changing anything. Cheap models only (no opus). No Co-Authored-By trailer and no mention of an AI in commits or PRs. No push or PR without the human asking.
<!-- maestro:next-session:end -->
