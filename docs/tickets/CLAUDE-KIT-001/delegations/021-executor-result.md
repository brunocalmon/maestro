## Summary

All seven items of brief 021 are done and the acceptance criteria pass. Neither finding named for archiving turned out to be still live. Nothing was staged or committed.

## Changed

- `README.md`: in `## Status` only, now says the previous multi-agent commands and modules have been removed and the workflow kit is not delivered yet. The Wiki sentence and link are unchanged.
- `docs/findings/internal/FIND-INT-005-antigravity-nunca-recebe-script-de-hook.md` → `docs/findings/archived/` (same name): status `fixed`, closed by removal in `33858f1`.
- `docs/findings/external/FIND-EXT-001-framework-documentator-sobrescreve-docs.md` → `docs/findings/archived/` (same name): status `fixed` because the tool is no longer here (`4ddc68d`). It says this is not an upstream fix and no upstream issue or PR is recorded. The previous status text is kept in the same cell.
- `docs/findings/internal/FIND-INT-009-adr-numbering-spec-0019-vs-0025.md`: new title and current evidence dated 2026-12-07; still `open`, with the ADR numbering rule to be decided before Phase 3.
- `docs/findings/internal/FIND-INT-011-doctor-absent-exit-code-question.md`: evidence updated from the current `src/doctor.ts` and `src/doctor/subsystems.ts`; still an open question, not answered.
- `docs/findings/README.md`: "spec do maestro" is now "issue no GitHub, ticket ou commit do maestro".
- `.gitignore`: removed the three `/specs.md` entries and their comments, plus the blank line after each so no double blank lines remain.

## Verification

`npm run verify` exited 0:
```
 Test Files  156 passed (156)
      Tests  469 passed (469)
```

`grep -n "specs" .gitignore docs/findings/README.md` gave no output (grep exit 1).

`git grep --untracked -n -E "FIND-INT-005|FIND-EXT-001"` (`--untracked` so the moved files are included). None of the hits is a link that needs fixing:
```
docs/tickets/CLAUDE-KIT-001/LOGBOOK.md:300
docs/tickets/CLAUDE-KIT-001/OVERVIEW.md:75
docs/tickets/CLAUDE-KIT-001/delegations/009-executor-result.md:74,84   (past record; :74 names the old internal/ path)
docs/tickets/CLAUDE-KIT-001/delegations/021-executor-brief.md:15,17,34,65
docs/findings/archived/FIND-EXT-001-...:1,5
docs/findings/archived/FIND-INT-005-...:1,5
docs/findings/internal/FIND-INT-013-...:8
```

`git status --short`:
```
 M .gitignore
 M README.md
 M docs/findings/README.md
 D docs/findings/external/FIND-EXT-001-framework-documentator-sobrescreve-docs.md
 D docs/findings/internal/FIND-INT-005-antigravity-nunca-recebe-script-de-hook.md
 M docs/findings/internal/FIND-INT-009-adr-numbering-spec-0019-vs-0025.md
 M docs/findings/internal/FIND-INT-011-doctor-absent-exit-code-question.md
?? docs/findings/archived/FIND-EXT-001-framework-documentator-sobrescreve-docs.md
?? docs/findings/archived/FIND-INT-005-antigravity-nunca-recebe-script-de-hook.md
```

`git diff --stat` (the untracked archived copies are not counted):
```
7 files changed, 14 insertions(+), 75 deletions(-)
```

`git diff --stat -- src resources tests scripts package.json .version-checksum.json` is empty. A diff of each archived file against `HEAD` shows only the Status line changed.

## Notes

- **Staging:** I did not use `git mv`, so stage both the deletions and the new files under `docs/findings/archived/`.
- **Commit named for FIND-EXT-001:** history does show the removal. `4ddc68d` deleted the skill under its former name, and the old script's md5 matches the one recorded in the finding. I cited the commit without writing the former name.
- **`docs/tickets/CLAUDE-KIT-001/FINDINGS.md` is now stale (not edited):** line 18 still has the old FIND-INT-009 title, and line 20 still cites "SPEC-0025 FR-005".
- **FIND-INT-009 file name:** it still says `spec-0019-vs-0025`. I kept it because the brief did not ask for a rename.
- **FIND-INT-011 has no gate now:** its old gate, "before Phase 1 changes `doctor`", passed without a decision. The finding says so and sets no new one, so you may want to set one.
- **README wording:** the agent profile code in `src/agents/` is still there. I did not count it as part of the removed multi-agent design.
- **Possible follow-ups, out of scope:**
  - `.gitignore` still has repeated blocks and two `SPEC-0005` comments (lines 42 and 92).
  - `src/extensions/router.ts:2` cites an "ADR 001" that has no file in the working tree (also recorded in FIND-INT-009).
- **FIND-INT-013:** items a to f are now addressed. I did not edit it, and I did not check item g.
