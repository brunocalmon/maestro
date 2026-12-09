# Next session — CLAUDE-KIT-001, Phase 8 (updated 2026-12-09)

## Prompt to paste

CLAUDE-KIT-001, Phase 8 follow-up (an intermediate phase, "8b"). Phase 8 was merged AS-IS, unvalidated, with `npm run verify` RED (2 known failing tests in `tests/docs-migrate.test.ts`) and delegation 107 half-done. Create the follow-up worktree from `main` with `maestro task open` (branch `feat/claude-kit-phase8-followup`). Start from `docs/tickets/CLAUDE-KIT-001/NEXT-SESSION.md`. Run `npm install && npm run build`, `node dist/cli.js ticket status`, `node dist/cli.js ticket check` (the global `maestro` binary is stale). First finish the 107 round (the "Left" list under State), get `npm run verify` green, bump the version once, then antagonist 108 on C-1 and C-13, then the open findings and the gate. PROGRESS.yaml still says phase 8 in-progress: keep it so until the follow-up ends. No Co-Authored-By trailer.

## State

- Done in Phase 8 (committed, `npm run verify` green at 2.1.107, 1913 tests):
  - FIND-INT-063: check O1 (what may live outside the repo) plus rule text in skills, briefing, router.
  - FIND-INT-068: `task close` ignored-path refusal rule.
  - ADR 0028 (PROPOSED), docs wiki layout `docs/{tickets,findings,adr,rfcs,prds,brainstorms,discussions,issues,workflow,agents}` plus root README.md.
  - `maestro docs init|migrate`, guard `guard-docs-layout`, check S1, doctor FAIL in the old layout, setup calls `docs init`.
  - This repo migrated to the new layout. Old-layout prose repaired (105).
  - Antagonist 103 fixes C-1..C-12 (commit 4aa43be).
- Antagonist 106: CHANGES_REQUIRED (`delegations/106-antagonist-result.md`).
  - C-1 (high): resume only works for an interruption after `git mv`. A failure inside M6, M7 or M8 leaves a tree the rerun refuses.
  - C-13 (medium): `docs migrate` rewrites paths even when nothing moved, so a second run is not a no-op.
  - WARNs: staged add inside a moving folder accepted on resume; misleading "left as it is" link WARN; setup WARN gaps; test gaps; ADR says `git diff --staged` where it should say `git diff HEAD`.
- Delegation 107 (executor) was launched with these final decisions. It may not have finished when the quota ran out:
  1. Rewrite only when something moved in this run or the run is resuming.
  2. Preflight writability of everything to rewrite, `git add` the touched paths after each step, resume accepts a dirty tree only if every path belongs to the plan.
  3. Fix the WARN texts and the ADR wording.
  4. Tests for M6/M7/M8 interruption, staged add/deletion, second run unchanged.
  Status: the executor stopped half-way and its work is committed as a WIP commit (tests not green, no build, no version bump). See `delegations/107-executor-result.md`. Done: C-13, C-1 preflight and resume, WARN texts, ADR wording, new tests. Left:
  1. Test "moves with git mv, shows renames only" fails: staged rewritten files show as `D`+`A` instead of `R`; fix the assertion (count those pairs). The behavior is right.
  2. The unstaged variant of the M6-interruption test fails: after a resume, also `git add` the paths in `dirty` after M6.
  3. Then `npm run build`, `npm run verify`, one `npm version patch --no-git-tag-version`, rebuild and re-verify, `node dist/cli.js ticket check`, commit, antagonist 108.

## What really remains

1. Close the 107 round: review, `npm run verify`, version bump once after the last src/resources edit, commit. Antagonist 108 re-check, fix again if needed.
2. Open findings: 042, 044, 045, 049, 059, 060, 061, 067; missing label `needs-triage`; the unobserved confirmation prompt; `CONTEXT.md`.
3. Gate with the human, one question at a time with a recommendation: accept ADR 0028; accept FIND-INT-062/063/068 (fixed, pending acceptance, not archived); decide each open finding; open the Phase 8 PR as draft, then ready and merge.
4. After the merge: `maestro task close --branch feat/claude-kit-phase8 --worktree /home/bcalmon/Projects/maestro-wt-phase8` from the primary repository, then `maestro task open` for Phase 9. Update PROGRESS.yaml for phase 8.
5. Peer session "Phase 5 & 6": decide whether to tell it that 068 was opened and taught (no reply sent so far).

## Rough estimate

Done: about 70% of Phase 8 (the wiki work, the largest item). Remaining: about one session for the 107 round plus re-check, and about one session for the open findings and the gate.
