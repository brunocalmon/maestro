## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-claude-kit`
(branch `feat/claude-only-workflow-kit`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Remove the dangling spec and decision tags from five hook resource files. The `specs/` folder was
removed in commit `0367690`, so these tags point to nothing.

Files and lines (confirm with the grep in Verification before editing):
- `resources/hooks/code-review-graph-stop.md:23` — `(SPEC-0023, DEC-002).`
- `resources/hooks/code-review-graph-update.md:22` — `(SPEC-0023, DEC-002).`
- `resources/hooks/graph-hint.md:17-18` — `(SPEC-0023,` at the end of line 17 and `DEC-003).` at the start of line 18
- `resources/hooks/skills-project-session.md:19` — `(SPEC-0024, DEC-005).`
- `resources/hooks/skills-project.md:21` — `(SPEC-0024, DEC-005).`

Rules for each occurrence (same as delegation 010):
1. A parenthesised list that contains only tags is deleted, with its leading space. For example
   `... (SPEC-0023, DEC-002).` becomes `....` with the sentence's final period kept.
2. When a sentence is left with a dangling space or a broken line, reflow the paragraph so it reads
   as normal prose. Do not change the sentence's meaning.
3. Keep the language of each sentence (these files are in English).

## Constraints

- Only these five files are in scope. Do not touch `.maestro/`, `src/` or `tests/`.
- Do not add any comment or sentence that mentions the removal, the old spec or this ticket.
- Do not change any other text.
- Version gate: `resources/` changes require one patch bump. Run `npm version patch --no-git-tag-version`
  exactly once, at the end. The current version is 2.1.40; it becomes 2.1.41. Do not bump again.
- Do not commit, do not `git add`, do not push.

## Acceptance criteria

1. `git grep -n -E "(SPEC|NFR|FR|AC|US|PR|DEC)-[0-9]{3,4}|DEC-00[0-9]|SPEC-00[0-9]{2}" -- resources` returns nothing.
2. Only the five files above changed, plus `package.json`, `package-lock.json` (version only) and `.version-checksum.json`.
3. `npm run verify` exits 0 with `Test Files 202 passed (202)` and `Tests 580 passed (580)`.

## Context

- Baseline before this change: commit `120cefa` (context-mode removal). Verify at that commit:
  202 files and 580 tests.
- These hook documents are the human-readable text of each hook; the scripts in `.maestro/hooks/` do not
  mirror them (verified: `git grep` of these tags finds nothing in `.maestro/`).

## Verification

Run from the repository root and include trimmed output in the return:
- the grep in Acceptance criterion 1, before and after the edits
- `npm run verify` (exit code and the `Test Files` and `Tests` lines)
- `git status --short` (no commit, no `git add`)

## Expected output

Markdown with these headings, in order:
- `## Summary`: files changed, lines changed.
- `## Changed`: one line per file with the before and after text of each edited sentence.
- `## Residual`: remaining matches, or `none`.
- `## Version`: old and new version.
- `## Verification`: trimmed output.
- `## Notes`: anything ambiguous. `none` if none.
