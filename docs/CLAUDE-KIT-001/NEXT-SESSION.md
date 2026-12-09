# Next session — after Phase 6 (written 2026-12-09)

State: Phase 6 delivered on `feat/claude-kit-phase6`, draft PR #8, version 2.1.86, `npm run verify` green (179 files, 1585 tests). Antagonist: two rounds, 0 FAIL, every WARN fixed or listed in `docs/workflow/enforcement-matrix.md`. Live check done (`AUDIT.md`, last section). Waiting for the human: the on-screen prompt of an interactive session, ADRs 0010–0024 (all `PROPOSED`), PR ready and merge.

Open: FIND-INT-042, 044, 045, 049, 059, 060, 061 (small), 062 (structure of `docs/`), 063 (truth outside the repository). Draft issue for a local search index: `ISSUE-DRAFT-records-index.md` (open it once `gh` is authenticated).

Prompt for the next session:

> CLAUDE-KIT-001, new clean session after Phase 6. Confirm PR #8 is merged and local `main` matches `origin/main`; remove the Phase 6 worktree if safe; create the next phase's branch in its own worktree; run `npm ci`; record the merge in LOGBOOK.md. Rebuild context from `docs/CLAUDE-KIT-001/` (`NEXT-SESSION.md`, `FINDINGS.md`, the end of `LOGBOOK.md`). First topic, by design discussion one question at a time and each with your recommendation: FIND-INT-062 and 063, the structure of `docs/` as a wiki (tickets, findings, ADRs, RFCs, PRDs, brainstorms, discussions, issues), produced and guarded by the tool, never by moving files by hand; start by checking the layout that `maestro setup` creates in another project. Then ADR. Model: haiku for mechanical work, sonnet for code, specs and the antagonist. Apply METHODOLOGY rules 8, 14 and 15. Show a short plan and wait for approval before any delegation. No Co-Authored-By trailer.
