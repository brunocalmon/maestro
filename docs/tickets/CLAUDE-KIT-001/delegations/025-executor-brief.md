## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-phase3`
(branch `feat/claude-kit-phase3`). You have no memory of earlier work. You edit files in the
working tree. You do not commit, `git add`, `git stash` or push.

## Task

Correct four inaccuracies in documents.

1. `docs/workflow/enforcement-matrix.md`, row RNF-03 and the "Hooks that exist today" table:
   state exactly what `resources/hooks/guard-secrets.md` blocks (read its script: which commands,
   with which flags, which file names, which environment dumps). Say that other ways of printing a
   secret are allowed, with examples: `head -n 5 .env`, `grep . .env`, `sed -n p .env`,
   `base64 id_rsa`, `printenv API_KEY`, `export -p`. Cite FIND-INT-024.
2. Same file, the rows that cite `resources/agents/maestro/behavior.md` as guidance today (RF-28,
   RNF-07, RNF-11, RNF-15, and any other): check whether anything loads that text into a Claude Code
   session (`src/agents/seed.ts`, `src/agents/read.ts`, `src/config/schema.ts`,
   `.claude/agents/maestro.md`, `AGENTS.md`, `src/setup/`). Make each row say what the code shows.
   If nothing loads it, it is text that no session receives, which is not guidance in force:
   reclassify the row (`none`, with the file mentioned) unless another source gives the guidance.
3. The planned `guard-pr-draft` gate (matrix row RF-19 and wherever else it is described in the
   matrix or in `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`): it must accept a skip of an optional
   antagonist recorded in `AUDIT.md` with its reason (`docs/tickets/CLAUDE-KIT-001/QUESTIONS.md`, Q14).
4. `docs/workflow/spec.md` §4, principles 2 and 4: they assume the antagonist always runs. Qualify
   them briefly, as principle 3 does, pointing to §5.4: a skipped optional antagonist leaves the
   human gate (Q14). Check the rest of the spec for the same assumption and report what you find.

## Acceptance criteria

1. Every statement about code is true of the file it cites.
2. The matrix keeps 43 requirement rows and its columns.
3. No change of meaning beyond the four items.

## Context

Documents are in English. The workflow is a target, not yet implemented.

## Constraints

- Edit only `docs/workflow/enforcement-matrix.md`, `docs/workflow/spec.md` and
  `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`.
- In `spec.md` §5.4 do not touch the paragraph "When it runs": it waits for a human decision.
- Temporary files go in a scratch directory outside the repository. Install nothing.

## Verification

Include trimmed output of the checks you ran on the code, the matrix row count and `git diff --stat`.

## Expected output

Markdown with `## Summary`, `## Verification`, `## Notes` (`none` if none).
