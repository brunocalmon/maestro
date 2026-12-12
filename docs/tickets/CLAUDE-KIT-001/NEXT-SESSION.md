---
ticket: CLAUDE-KIT-001
mode: full
updated: 2026-12-12
---

# Next session — CLAUDE-KIT-001, Phase 8 gate

The maestro writes the prompt for the next session between the two markers
below, as plain text, and replaces the whole block each time. `maestro ticket
status` copies it verbatim.

<!-- maestro:next-session:begin -->
CLAUDE-KIT-001, Phase 8 gate (phase 8c is delivered). Worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`, from `main` at `fffdcca`, version 2.1.112, never pushed. Start as `cd /home/bcalmon/Projects/maestro-wt-phase8c && claude --agent maestro`, then `npm install && npm run build`, `node dist/cli.js ticket status`, `node dist/cli.js ticket check`, `node dist/cli.js doctor`.
State: steps 108 to 116 done (`LOGBOOK.md`, `delegations/`); `npm run verify` green with 2102 tests; `ticket check` 15 OK, 0 WARN. Step 116 was checked by the maestro only (the two FAIL of review 115 reproduced), by the human's choice.
ADR 0028 and FIND-INT-062, 063, 068 are accepted; 035, 062, 063, 068, 075 are archived. To do, in order: (1) finish Phase 8: write the operating guide (empty and existing project, commands really run) with the section "How the Maestro delegates" (FIND-INT-083), then check the four Phase 8 criteria of `REQUIREMENTS.md`; (2) Phase 9; (3) manual consolidation of this ticket (disposition table, state documents, antagonist), then close; (4) after the merge: build and run `maestro setup` from the main checkout, review the skills diff (FIND-INT-081, 082) and check the guards in a live session (decided by the human, 2026-12-12). Ticket 1 stays open.
Not verified: the `fetch-depth: 0` in CI (only runs after a push), the alias prompt end to end, the real skills installer with a name clash.
Present a plan and wait for approval before delegating or changing anything. Cheap models only (no opus). No Co-Authored-By trailer and no mention of an AI in commits or PRs. No push or PR without the human asking.
<!-- maestro:next-session:end -->
