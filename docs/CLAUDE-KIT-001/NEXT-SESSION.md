# Next session — after Phase 7, first topic (written 2026-12-09)

State: branch `feat/claude-kit-phase7` in `/home/bcalmon/Projects/maestro-wt-phase7`, from `main` at `8e9c4d3`, `npm run verify` green (182 files, 1667 tests), version 2.1.91. Delivered: the task life cycle (`maestro task open|close|tmp`, ADRs 0025 and 0026 PROPOSED, `docs/workflow/task-life-cycle.md`). Antagonist: two rounds, 0 FAIL at the end, round 3 is the human's call.

Waiting for the human at the gate: Q58 (squash-merged branch in `task close`); accept ADR 0025 and 0026 (check that the principles in 0026 are the human's own words); promote working agreement 15 to a product rule or not; round 3 of the antagonist on 086 and 087 (recommended: the code removes files); review FIND-INT-064 and 065 (then `fixed`); push, PR and merge.

Next topics, one question at a time with a recommendation: FIND-INT-062 and 063 (structure of `docs/` as a wiki, produced and guarded by the tool; start from the layout of `maestro setup` in `/home/bcalmon/Projects/Interviews/driver-car-management`, move nothing by hand), then ADR; `CONTEXT.md` (AGENTS.md cites it, it does not exist: ask whether to create it); the open findings 042, 044, 045, 049, 059, 060, 061; the label `needs-triage` is missing; the on-screen confirmation prompt is still not seen (a hook stop of `rm -rf` showed as a hook error, FIND-INT-065). Two antagonist temp directories from the first rounds are in `/tmp/tmp.*` for the human to remove once.

Closing this phase is the first real use of `maestro task close --branch feat/claude-kit-phase7 --worktree /home/bcalmon/Projects/maestro-wt-phase7` from the primary repository, then `maestro task open` for the next one.

Prompt for the next session:

> CLAUDE-KIT-001, new clean session after Phase 7. Start from `docs/CLAUDE-KIT-001/NEXT-SESSION.md`. First, own the whole cycle: run `maestro task close` for Phase 7 only after the PR is merged (state each step; `verify` green on the updated `main` before any cleanup), then `maestro task open` for the next phase. Then the gate topics and FIND-INT-062 and 063. One question at a time, each with a recommendation. Show a short plan and wait for approval before any delegation. No Co-Authored-By trailer.
