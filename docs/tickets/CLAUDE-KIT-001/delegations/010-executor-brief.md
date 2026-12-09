## Role

You are the executor for CLAUDE-KIT-001 in the repository at
`/home/bcalmon/Projects/maestro-wt-claude-kit` (branch `feat/claude-only-workflow-kit`).
You have no memory of earlier work. You change files in the working tree and
you do not commit.

## Task

Remove the traceability tags that point to specifications that no longer exist.
The `specs/` folder was removed in commit `0367690`, so every tag of the form
`SPEC-NNNN`, `FR-NNN`, `NFR-NNN`, `AC-NNN`, `US-NNN`, `PR-NNN`, `DEC-NNN`, and
every reference to a spec by number ("spec 0021", "spec-0022", "SPEC 0024"), is
now a dangling reference. Remove them from the code, the tests and the scripts
in the scope below, and keep every sentence readable and true.

In scope (only these paths):
- `src/`
- `tests/`
- `scripts/`
- `.maestro/hooks/` (shell scripts only; see Constraints)
- `.claude/scripts/` and `.claude/hooks/` if they exist (not `.claude/skills/`, which is vendored)

Out of scope: `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/`, `resources/`, `.maestro/extensions.json`,
`.maestro/install.json`, `.maestro/config.yaml`, `.maestro/approved-commands.json`,
`.claude/settings.json`, `package.json`, `package-lock.json`, `.version-checksum.json`.
Do not touch these files, even if they contain a tag. List them in the return.

How to do it, per occurrence:
1. Delete every line that is only a `// TRACEABILITY: ...` comment.
2. Delete parenthesised lists that contain only tags, for example `(SPEC-0024, FR-006, PR-004)`.
   Also `(`AC-003`)` and `(FR-001, AC-002)`.
3. In a test title or `describe` name, drop the tag and its separator. Example:
   `describe("AC-017 — hook de sessão copia o que falta", ...)` becomes
   `describe("hook de sessão copia o que falta", ...)`.
4. In prose, when a tag is one of several anchors, delete it and fix the punctuation.
   When the tag was the only anchor, rewrite the sentence so it states the fact itself
   (for example, "Since SPEC-0024 the section lives in AGENTS.md" becomes
   "The section lives in AGENTS.md"). If the sentence only made sense as a reference to the
   removed spec, delete the sentence.
5. Renames: rename `tests/helpers-hooks.ts`, `tests/helpers-shell-guards.ts`,
   `tests/helpers-skills.ts` and `tests/fixtures/context-mode/` to names without `spec-00NN`
   (for example `tests/helpers-hooks.ts`, `tests/helpers-skills.ts`, and so on; pick one
   clear name per helper and fixture directory, and report the mapping). Update every import
   and path in the repository that uses the old names.
6. Do not rename test files only for the tags, unless the file name itself contains a
   spec number.

Constraints (hard rules):
- Behaviour must not change. Logic, values, exports, output strings and test assertions stay
  the same. Only comments, JSDoc, test titles, `describe` names and the renames in step 5 change.
- If a tag is inside a string that the program prints or compares (user-facing output, a
  serialised value, a hash input), do not change it. Report the file and line instead.
- Do not change the content of `.maestro/hooks/*.sh` if the same script body is mirrored in
  `.maestro/extensions.json`, because that would create drift. If a hook script has a tag only in a
  comment, change it only when `npm run verify` stays green. Otherwise revert that file
  (`git checkout -- <file>`) and report it. Do not use `git stash`.
- Do not commit. Do not `git add`. Do not push. Do not edit `docs/tickets/CLAUDE-KIT-001/`.
- Do not add any new comment that mentions the removal, the old spec, or this ticket.
- Keep the code style of each file (indentation, quote style, language of the surrounding text:
  many comments are in Portuguese, keep the language of each sentence).
- Version gate: `src/` changes require one patch bump. Run `npm version patch --no-git-tag-version`
  exactly once, after all edits are done. Do not bump it again.

## Acceptance criteria

1. No line in the scope matches `(SPEC|NFR|FR|AC|US|PR|DEC)-[0-9]{3,4}` (case sensitive), and
   no line matches `spec[- ]0?[0-9]{3,4}` (case insensitive), except the lines listed in the return
   under "Residual", each with the reason.
2. No `// TRACEABILITY:` line remains in the scope.
3. No test title, `describe` or `it` name contains a tag.
4. The renames in step 5 are done, and no file in the repository (outside `docs/tickets/CLAUDE-KIT-001/`,
   `docs/findings/`) imports the old names.
5. `npm run verify` exits 0, with the same number of passing tests as before your change (the
   baseline is 587 tests in 204 files; if the count differs, explain why in the return).
6. Behaviour unchanged: no assertion was changed or removed, except a deletion of a
   tag-only title, which must keep the test body identical.

## Context

- The repository is the Maestro CLI (TypeScript, vitest). Baseline before your change: `npm run verify`
  exits 0; `Test Files 204 passed (204)`, `Tests 587 passed (587)`.
- Tag counts before your change (tracked files in the scope): about 271 files with at least one tag.
  Use `git grep -n -E "(SPEC|NFR|FR|AC|US|PR|DEC)-[0-9]{3,4}" -- src tests scripts .maestro .claude ':!.claude/skills'`
  as the starting list. Work file by file.
- Some tags are part of the test traceability layer. Removing them does not remove any test.
- The maestro code has an approval gate and a checksum gate. `scripts/check-version-checksum.mjs` blocks
  `npm run build` when `src/` changed without a version bump; step "Version gate" above handles it.

## Verification

Run these from the repository root and include the output (trimmed to the relevant lines) in the return:
- `git grep -n -E "(SPEC|NFR|FR|AC|US|PR|DEC)-[0-9]{3,4}" -- src tests scripts .maestro .claude ':!.claude/skills'`
  (expected: only the lines listed under "Residual")
- `git grep -n -i -E "spec[- ]0?[0-9]{3,4}" -- src tests scripts .maestro .claude ':!.claude/skills'`
- `npm run verify` (expected: exit 0, `Test Files 204 passed`, `Tests 587 passed`)
- `git status --short` (expected: only in-scope files and the version files, no new untracked file)

## Expected output

Write the return as Markdown, with these headings, in this order:

- `## Summary`: how many files changed, how many lines removed or rewritten, number of renames.
- `## Renames`: a table of old path, new path, and the files that were updated to match.
- `## Residual`: each remaining match from the first verification command, with path, line and reason
  (for example: "user-facing output string", "out of scope"). Write `none` if there are none.
- `## Reverted`: any file reverted and why. Write `none` if there are none.
- `## Verification`: the output requested above, trimmed.
- `## Notes`: anything the maestro must decide; include any sentence you were unsure how to rewrite
  (file and line), so the maestro can decide. Write `none` if there are none.
