Audit of ADR 0032, 0033, 0034 and AC-01 to AC-09 (contract C1-C6). One point needs a change: AC-05 and AC-06 do not hold under the old docs layout. Read-only: `git status --short` was empty at the start and at the end. I did not run tests, `npm run verify` or the symlink scenarios, so claims about the code were checked by reading it.

Paths are relative to `/home/bcalmon/Projects/maestro-wt-fix001`.

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | PASS | No contract item asks for more requirement coverage, and I found no reproduced critical finding under this heading. Checked `REQUIREMENTS.md` (RF-01..03, RNF-01/02, edge cases) against the three ADRs and AC-01..09 (`docs/tickets/CLAUDE-FIX-001/OVERVIEW.md:37-46`). |
| 2 | Granularity of the ADRs (C1) | PASS | Each ADR has one decision sentence: `docs/adr/0032-*.md:30-32` (what rejects), `0033-*.md:38-41` (when `setup` writes), `0034-*.md:33-35` (when the projection writes). The bullets under each define its terms and add no second decision. |
| 3 | Rigor of contracts and payloads (C2, C3) | PASS | `0032-*.md:34-59` defines the contract, unmet item, critical list and "reproduced", and keeps nine criteria and `APPROVED` only with nine `PASS`. `judge()` in `src/ticket/record-checks.ts` reads only the result table and the `VERDICT:` line, so an observations list needs no change there. |
| 4 | Concurrency, idempotency, consistency (C4) | PASS | `0033-*.md:38-41,60-65` writes over a file only when its checksum equals the record and no link is in its path, so edited, unrecorded and linked files are left. For 0034, `src/skills/project.ts` keeps edited and unrecorded copies (`0034-*.md:18-19`), and `:33-35` adds the link condition. A second run is covered by AC-05 and AC-05b. |
| 5 | Edge cases and failure modes | PASS | No unmet contract item here. Dangling links, linked parents, non-regular files and folders resolving outside are named (`0033-*.md:60-63`), as is an interrupted replacement (`:73-74`). The old-layout case is counted once, under 9. |
| 6 | Regression risk and overlaps (C5) | PASS | The claims about present code match it: `src/setup/templates.ts:60-68` never overwrites; `projectSkills` keeps edited and unrecorded copies and checks no link in the destination; `deliverLocalSkills` writes with `writeFileSync`, which follows links; `.agents -> .claude` exists in this repository. See observation 1 on the hooks. |
| 7 | Methodological conformance | PASS | One ADR per decision, all `PROPOSED`, listed in `docs/adr/README.md` and the ticket's `adr/000-index.md`. Each has validation criteria with real temporary folders, as `METHODOLOGY.md` asks. |
| 8 | Testability without mocks | PASS | `0032` "Validation criteria", `0033-*.md:81-92` and `0034-*.md:55-59` are all file, checksum and symlink states that a temporary project can build. |
| 9 | Traceability and acceptance criteria (C6) | WARN | AC-05 and AC-06 cannot be verified as written for a project with the old docs layout. Details below. |

**Criterion 9, the scenario**

1. A project has a recorded, unedited older file in `docs/tickets/_template/`, and also an old-layout marker such as `docs/T-1/INDEX.md` or tracked `findings/internal` (`oldLayoutFound`, `src/docs/scan.ts`).
2. `src/setup/templates.ts:52` sets `oldLayout`, and `:54` (`if (oldLayout && source === "templates") continue;`) skips every ticket template before any comparison.
3. AC-05 (`OVERVIEW.md:41`) says such a file "is replaced, re-recorded and reported, unless AC-06 or AC-07 keeps it". Neither keeps it.
4. AC-06 (`:43`) says an edited or unrecorded differing file is "reported on every run". The skip means it is not reported.

Neither the three ADRs nor `OVERVIEW`, `REQUIREMENTS`, `ARCHITECTURE` or `METHODOLOGY` mention the old layout (`grep -n -i "old layout\|oldlayout\|old-layout"` returns nothing, rc=1). An executor therefore cannot tell whether to remove the skip or keep it, and two verifiers could judge AC-05 differently depending on the fixture.

**Items to change**

1. State the old-layout case in AC-05 and AC-06, and in ADR 0033. Either ticket templates are excepted (neither written nor reported while the old layout is found, which is what the code does now), or the skip is removed and the delivery applies the rule there too. The first is the smaller change.

**Observations**

1. `pre-existing`, worth recording: two installed shell hooks also copy `.agents/skills/*` into `.claude/skills` with no link or real-location check (`resources/hooks/skills-project.md:30-39`, `skills-project-session.md:24-33`). With `.claude` linking outside the project, they write an absent skill there. ADR 0034 names only `deliverLocalSkills` as a remaining writer (`:49-51`), and `resources/hooks` is outside the ticket's scope. It lowers no criterion because AC-07 speaks of `setup`, the hooks never replace a file, and this delivery does not change them. Consider naming them in ADR 0034's "Paid".
2. ADR 0034's decision sentence states only the link and location conditions. Keeping edited and unrecorded copies appears only in its Context, and its validation criteria test neither. A test would stop the new write rule from dropping that protection.
3. ADR 0034 says a copy it may not write "keeps its entry" (`:40-41`). Today `projectSkills` pushes no record when the source is or holds a link, so that entry is dropped. The ADR should say whether this case changes, and which check comes first when source and destination are also one folder.
4. AC-07 covers "template, runbook or workflow skill" files, while ADR 0034 covers every projected skill. The `.claude`-outside test should include a non-workflow skill.
5. ADR 0034's context says a linked recorded destination "is replaced by a folder". In the code this also needs the source to differ from the record. The test must change the source, or it passes without any fix.
6. ADR 0032 "Unmet" (`:41`) covers an item with no evidence that it holds, but does not say that an item with some evidence and one counterexample is unmet. Nor does it say when the result is `WARN` and when `FAIL`; neither changes the verdict.
7. ADR 0033 does not say whether an existing `templates` entry is dropped or kept for a folder now filled by projection. A stale entry could leave a permanent `doctor` warning.
8. `pre-existing`: `directoryChecksum` (`src/skills/project.ts:33-47`) throws on a directory link inside a copy. In `src/setup/layout.ts` the surrounding `try` would then silently skip the remaining divergence checks.
9. `docs/adr/README.md` still says "ADRs 0018–0033 have no spec or design number", which should now include 0034.

VERDICT: CHANGES_REQUIRED
