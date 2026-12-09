## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-phase2`
(branch `feat/claude-kit-phase2`). You have no memory of earlier work. You change files
in the working tree. You do not commit, do not `git add`, do not `git mv`, do not `git stash`, do not push.

## Task

Phase 2: make `README.md`, `docs/findings/` and `.gitignore` match the repository after the Phase 1 removals.
Docs only. Verify each claim against the repository before you write it.

1. `README.md`, section `## Status`. It says the commands and modules of the previous multi-agent design are
   still in the code. They were removed. Rewrite that statement so it is true. Keep the sentence and link that
   point to the ticket Wiki. Do not claim that the workflow kit is already delivered; later phases deliver it.
2. Archive `docs/findings/internal/FIND-INT-005-*.md`: its subject, the `antigravity` target, was removed in `33858f1`.
   Move the file to `docs/findings/archived/` and set its status to `fixed`, saying it was closed by removal, with the commit.
3. Archive `docs/findings/external/FIND-EXT-001-*.md`: the tool it targets (`.claude/skills/framework-documentator`) is
   not in this repository. Move it to `docs/findings/archived/` and set its status to `fixed`, saying it was closed
   because the tool is no longer here. Say that this is not an upstream fix, and that no upstream issue or PR is
   recorded as opened. Do not name a commit for the removal unless git history shows one.
4. `docs/findings/internal/FIND-INT-009-*.md`: its evidence cites files and lines that no longer exist. Replace it with
   what is true now, dated 2026-12-07. It stays `open`. The question that remains is the ADR numbering rule,
   to be decided before Phase 3.
5. `docs/findings/internal/FIND-INT-011-*.md`: it cites `SPEC-0025`, whose file and code tag are gone. Update the
   evidence from the current `src/doctor.ts`, dated 2026-12-07. It stays an open question: no decision is recorded.
   Do not answer it.
6. `docs/findings/README.md`: it names "spec do maestro" as a form of definitive fix. There are no specs now.
   Replace those words with wording that fits GitHub Issues, tickets and commits. Change nothing else.
7. `.gitignore`: remove the three `/specs.md` entries, each with the comment line above it that describes it.

## Acceptance criteria

1. `README.md` has no statement that removed commands or modules are still in the code; only the `## Status` section changed.
2. `docs/findings/archived/` holds FIND-INT-005 and FIND-EXT-001 with status `fixed` and the reason; neither remains in
   `docs/findings/internal/` or `docs/findings/external/`. Their other content is unchanged.
3. FIND-INT-009 and FIND-INT-011 cite only paths, lines and commits that you checked, and are still open.
4. `grep -n "specs" .gitignore docs/findings/README.md` shows no `/specs.md` entry and no "spec do maestro".
5. The `.gitignore` diff removes only those entries and their comments.
6. `npm run verify` exits 0.
7. `git diff --stat -- src resources tests scripts package.json .version-checksum.json` is empty.

## Context

- Phase 1 removed code, commands and the `specs/` folder (`specs/` in `0367690`).
- The evidence behind this task is `docs/findings/internal/FIND-INT-013-stale-references-after-phase-1.md` (items a to f).
  Do not edit that file.
- Expected test counts: 156 test files, 469 tests.

## Constraints

- Keep the language each file already has (several finding files are in Portuguese).
- If a finding named for archiving turns out to be still live, do not move it; report why.
- Do not edit `docs/`, `src/`, `resources/`, `tests/`, `scripts/`, `AGENTS.md`, `.claude/`, `.maestro/`,
  `docs/findings/archived/` files that were there before, or the other findings. If one of them needs a change
  (for example a link to a moved file), report it under Notes.
- No version bump.
- Do not run `maestro setup`, any documentation generator, or any command that writes outside the worktree
  (test and build commands excepted). Do not use `npm install -g`, apt or `uv tool install`.

## Verification

Run from the repository root and include trimmed output:
- `npm run verify` (exit code, `Test Files` and `Tests` lines)
- the grep of acceptance criterion 4
- `git grep -n -E "FIND-INT-005|FIND-EXT-001"` (links that may point at the old paths)
- `git status --short` and `git diff --stat`

## Expected output

Markdown with these headings, in order: `## Summary`, `## Changed` (one line per file, moves included),
`## Verification`, `## Notes` (ambiguities and anything for the maestro to decide; `none` if none).
