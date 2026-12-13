| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | `PASS` | No contract item is specifically about completeness. I checked `REQUIREMENTS.md` RF-01 to RF-03, RNF-01, RNF-02, BR-01 and the six edge cases against ADR 0032-0034. The gaps found are counted under 3, 5, 6 and 9. |
| 2 | Granularity and precision of the ADRs | `PASS` | C1. Each ADR has one decision sentence (0032 "A criterion is `WARN` or `FAIL` only for...", 0033 "`setup` writes a delivered file only when...", 0034 "The skill projection writes only a copy that it may write..."). The bullets refine that one decision. |
| 3 | Rigor of contracts/schemas and real payloads | `FAIL` | C5. ADR 0034, Consequences: "**Gained:** `setup` writes no skill outside the project and removes no link." This is false with the code the ADRs leave unchanged. `setup` calls `deliverLocalSkills(root, adapter.skillDirs)` (`src/setup/run.ts:162-181`, called in both write paths just before the projection). `skillDirs` is `[".claude/skills", ".agents/skills"]` (`src/targets/claude-code.ts:30`). `realSkillWriteEnvironment` (`src/skills/deliver.ts:34-43`) does `mkdirSync` and `writeFileSync` with no link check. Scenario: with `.claude` linking outside the project, `setup` still writes `maestro-extension-creator` there, over whatever is there. The validation criterion "`.claude` linking outside the project receives nothing" therefore holds only for `projectSkills` called alone, not for `setup`. The overwrite itself is `pre-existing`; the claim is what fails. C2 and C3 hold: `judge()` in `src/ticket/record-checks.ts` accepts an observations list next to the table and verdict. |
| 4 | Concurrency, idempotency, data consistency | `PASS` | C4. ADR 0033 excludes edited, unrecorded and linked files in its decision sentence. For ADR 0034, `src/skills/project.ts:82-93` keeps edited and unrecorded copies, and the decision adds the link rule. A record lost after a replacement repairs itself through "A file equal to the shipped one is left, and recorded". The second-run claim is counted under 9. |
| 5 | Edge cases and failure modes | `FAIL` | Reproduced broken install (scenario; nothing can run yet). `.agents/skills/delegate` is a symlink to a folder elsewhere (for example the person's dotfiles) and `.claude/skills/delegate` is absent. Under ADR 0033 the source "exists and is not the same real folder", so the delivery "writes nothing there". The projection never fills it: `readdirSync(..., {withFileTypes: true})` reports a link as not a directory, so `src/skills/project.ts:67` does `continue` silently (line 68 is never reached for it). The workflow skill is not installed and nothing is reported, because an absent file is not one "that is not the shipped one". A real source folder containing a symlink ends the same way (`project.ts:68`, `skipped`). |
| 6 | Regression risk and overlaps | `FAIL` | Same scenario as 5, caused by the delivery. Today `deliverTemplates` writes `.claude/skills/delegate/SKILL.md` whenever it is absent, whatever `.agents` holds (`src/setup/templates.ts`, `if (!existsSync(to))`). The "separate projection source" rule takes that away without ensuring the projection can fill the folder. |
| 7 | Methodological conformance | `PASS` | `METHODOLOGY.md`: one ADR per decision (0034 was split out), tests with real folders and no mocks, idempotency named. No contract item and no critical finding under this heading. |
| 8 | Strict testability without mocks | `PASS` | The validation criteria of 0033 and 0034 and AC-04 to AC-07 use temporary folders, real symlinks and file reads. None needs a mock. |
| 9 | Traceability and acceptance criteria | `FAIL` | C6, two items. See below. |

**Criterion 9, item 1: AC-06 contradicts ADR 0033.**
- AC-06 says "any differing file of a workflow skill with a separate projection source ... is byte for byte unchanged and reported on every run".
- The same ADR says "The projection fills that folder", and so does `REQUIREMENTS.md` edge case 6.
- The projection replaces a recorded, unedited copy when its source changes (`src/skills/project.ts:94-97`, `rmSync` then `cpSync`), and creates an absent one (`:73-78`). A file that differs from the shipped one is then changed, so AC-06 fails on correct behaviour.
- "Reported on every run" also depends on call order. The full path runs the delivery before the projection (`run.ts`, `deliverTemplates` then `projectSkillsForTarget`), and the already-configured path runs them the other way round. On a full run with an absent or outdated copy, the delivery reports before the projection has written.

**Criterion 9, item 2: AC-05 cannot hold as written for `maestro setup`.**
- AC-05 says "a second run changes no file and no record entry"; ADR 0033's validation criteria say the same.
- The CLI always passes `skills` (`src/cli.ts:197`), so `alreadyDone` is false (`run.ts`, `hooksAlreadyDone && !opts.skills && ...`).
- Every run therefore takes the full path, which rewrites `.maestro/install.json` with a new `trace` and new `installedAt` in the hook and skill entries.
- The criterion passes only in a test that omits `skills`. It does not say which run it means, or that it means only the delivered files and the `templates` entries.

**Observations**
- `pre-existing`: `deliverLocalSkills` overwrites an edited `maestro-extension-creator` on every run and writes through links (`run.ts:162-181`, `deliver.ts:34-43`).
- `pre-existing`: `directoryChecksum` throws on a dangling link or a link to a folder inside a copy (`project.ts:40-45`). `setup` then aborts instead of listing the copy as `skipped`, as ADR 0034 says.
- `directoryChecksum` ignores empty folders and file modes. A person's empty subfolder or `chmod` in a projected copy is lost at the next `rmSync`.
- A recorded, unedited file made read-only would make the new replacement throw, and nothing in `run.ts` catches it, so the upgrade stops partway.
- The ADR 0034 decision sentence does not mention edited or unrecorded copies; it relies on the current code, described only in its Context.
- The "writes only when" sentences of 0033 and 0034 never require the refresh: a `setup` that replaces nothing would satisfy the decision sentence.
- ADR 0034 says a copy it may not write is "listed as skipped", while edited copies are listed as `kept` today.
- Several ADR 0034 validation criteria have no AC: a recorded destination that is a link, `.claude` linked inside the project, and third-party skills (AC-07 names only templates, runbooks and workflow skills).
- With `docs/` linking outside, `createLayout` still creates folders and READMEs outside. It also serves `docs init` and `docs migrate`, while ADR 0033 speaks only of `setup`.
- An installed project whose briefing or `AUDIT.md` template has no record keeps the old text while its Antagonist gets the new rule.
- ADR 0032: for an analysis delivery, two readers may differ on whether a proposed decision "causes" a defect it merely does not address. Also, "overwrite of files" read literally covers the intended refresh of ADR 0033.

**Checks run:** `git status --short` was clean and `git diff main --stat -- src/ticket` was empty. I did not run `npm run verify` or any scenario, since they write files; the scenarios above come from reading the code.

**Items to change**
1. ADR 0034: narrow the "writes no skill outside the project" claim and its validation criterion to the projection, or bring the bundled-skill writer under the rule.
2. ADR 0033: say what happens to a workflow skill whose separate source the projection cannot copy (a link, or containing one). The delivery should still write the absent files, or `setup` should report the skill as not installed.
3. AC-06: separate the delivery from the projection, so that a copy the projection may replace or create is not required to stay unchanged. Say on which run, and by which step, it is reported.
4. AC-05 and the ADR 0033 validation criteria: limit "second run changes no file and no record entry" to the delivered files and the `templates` and `projections` entries, or name the path tested.

VERDICT: CHANGES_REQUIRED
