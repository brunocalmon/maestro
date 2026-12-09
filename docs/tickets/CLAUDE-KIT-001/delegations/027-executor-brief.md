## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-phase3`
(branch `feat/claude-kit-phase3`). You have no memory of earlier work. You edit files in the
working tree. You do not commit, `git add`, `git stash` or push.

## Task

Four corrections in two documents. Read only the passages named and what they cite.

1. `docs/workflow/enforcement-matrix.md`: the legend (near line 17) says the Planned column shows
   "the strongest mechanism a phase delivers". Rows RNF-06, RNF-09, RF-12 and RF-14 do not follow
   it: RNF-06 cites the Phase 6 `stop-logbook` hook but is labelled `check`; RNF-09 omits the
   Phase 6 `guard-approval-gate` and `guard-pr-draft`; RF-12 and RF-14 cite Phase 7 checks but are
   labelled `skill`. The Phase 6 and 7 lists are in `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`. Make
   rows and legend agree. If a cited mechanism covers only part of a requirement, say so in the row.
2. Same file, the `protect-authorship` row in the hooks table, and any requirement row relying on
   it: state its limits as read from the script in `resources/hooks/protect-authorship.md`
   (what the command must contain, where the trailer is read from, which names match, and what
   therefore passes). Cite FIND-INT-021.
3. `docs/workflow/spec.md` §10: the L4 row says only "*Removed*". Give the reason: it concerned an
   appendix of the source document that is not copied into this repository. In L5, remove or
   explain "(action prompt)", which names a document that is not in the repository.
4. Same §10: add two open limitations, without designing a solution: (a) the record in `AUDIT.md`
   of a skipped optional antagonist has no defined format, although a planned hook and check must
   read it (§5.4); (b) the ADR numbers form one sequential series while tickets work in parallel
   worktrees, and no rule says how a collision is detected or who renumbers.

## Acceptance criteria

1. Every statement about code is true of the file it cites.
2. The matrix keeps 43 requirement rows and its columns.
3. No change of meaning beyond the four items.

## Context

Documents are in English. The workflow is a target, not yet implemented.

## Constraints

- Edit only `docs/workflow/enforcement-matrix.md` and `docs/workflow/spec.md`.
- In `spec.md` do not touch §5.4: it waits for a human decision.
- Temporary files go in a scratch directory outside the repository. Install nothing.

## Verification

Include the matrix row count and `git diff --stat`.

## Expected output

Markdown with `## Summary`, `## Verification`, `## Notes` (`none` if none).
