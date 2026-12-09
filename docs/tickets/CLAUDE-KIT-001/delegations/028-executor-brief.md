## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-phase3`
(branch `feat/claude-kit-phase3`). You have no memory of earlier work. You edit files in the
working tree. You do not commit, `git add`, `git stash` or push.

## Task

Apply one human decision, recorded as Q17 in `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md`:

> When the antagonist is optional by configuration, the human may close the gate at any time,
> whatever verdict it returned (including `CHANGES_REQUIRED`, `ESCALATE_TO_HUMAN` or the rounds
> used up). `AUDIT.md` records that the verdict was overridden, with the reason. A mandatory
> antagonist is not affected.

Places to update (search for "skip" to find any other that now says less than the rule):

1. `docs/workflow/spec.md` §5.4: state the rule next to the one for a skip.
2. Same file, §10, L13: the undefined record format covers an overridden verdict too.
3. `docs/adr/0019-antagonist-mandatory-by-default.md`: record it as part of the decision, citing Q17,
   in the same way Q14 and Q16 are recorded there. The status stays `PROPOSED`.
4. `docs/workflow/enforcement-matrix.md`, row RF-19: the planned gate also accepts a recorded override.
5. `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`, the Phase 7 note on accepting a recorded skip: same.

## Acceptance criteria

1. The five places say the same thing, and none lets a mandatory antagonist be overridden by it.
2. No format for the record is invented.
3. No other change of meaning. The matrix keeps 43 requirement rows.

## Context

Documents are in English. The workflow is a target, not yet implemented.

## Constraints

- Edit only the files named above, plus any file under `docs/workflow/` or `docs/adr/` that your
  search shows now contradicts the rule. Report, do not edit, places that are merely less detailed
  and already point to §5.4.
- Temporary files go in a scratch directory outside the repository. Install nothing.

## Verification

Include the output of your search and `git diff --stat`.

## Expected output

Markdown with `## Summary`, `## Verification`, `## Notes` (`none` if none).
