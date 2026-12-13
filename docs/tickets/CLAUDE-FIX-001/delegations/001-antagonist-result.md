Audit of CLAUDE-FIX-001: ADR 0032, ADR 0033 and AC-01 to AC-09. Paths are relative to `/home/bcalmon/Projects/maestro-wt-fix001`. I wrote nothing. `git status --short` was empty. I ran no tests and no `npm run verify`.

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | `PASS` | RF-01 and RF-02 are carried by ADR 0032, and RF-03 by ADR 0033 (`REQUIREMENTS.md`). The definition gaps are counted under 3 and the symlink gap under 5. |
| 2 | Granularity and precision of the ADRs | `WARN` | C1 is unmet for ADR 0033. The Decision sentence (lines 33-35) says nothing about symbolic links. The extra bullet at line 36, "A path reached through a symbolic link is never written", also governs creating absent files, which is a different rule from when to replace one. ADR 0032 passes C1: its bullets define the terms of its one sentence. |
| 3 | Rigor of contracts, schemas and payloads | `FAIL` | C3 and C5 are unmet (items A and B below). C2 holds: `judge()` (`src/ticket/record-checks.ts:52-84`) reads only table rows and `VERDICT:` lines, so an Observations list needs no change in `src/ticket/`. `git diff main --stat -- src/ticket` is empty. |
| 4 | Concurrency, idempotency, data consistency | `PASS` | C4 holds in the decision. The record changes only on a write or replacement, or on adopting a file identical to the shipped one (`src/setup/templates.ts:64-67`), so an edited file never equals it. A second run finds the file equal to the shipped one and leaves it. |
| 5 | Edge cases and failure modes | `WARN` | Item C: an absent file behind a linked folder is undefined, and the two artifacts contradict each other. |
| 6 | Regression risk and overlaps | `PASS` | The contract has no regression item, and I found no critical finding beyond item C. `tests/setup-delivers-templates.test.ts` keeps its edited and unrecorded files under the new rule, since none of them equals its record. |
| 7 | Methodological conformance | `PASS` | Each decision has its own ADR with the six sections. `METHODOLOGY.md` asks for real temporary folders, which ADR 0033's validation criteria use. |
| 8 | Strict testability without mocks | `PASS` | AC-04 to AC-07 can all use temporary folders, as `tests/agents-seed-refresh.test.ts` already does, symlinks included. The wording of AC-03 and AC-07 is counted under 9. |
| 9 | Traceability and acceptance criteria | `FAIL` | C6 is unmet for AC-03 and AC-07 (item D). |

**A. C3: two readers would judge the same remark differently (ADR 0032, lines 30-45)**
1. **"Reproduced" and the read-only Antagonist.** A scenario with file and line is accepted only "when nothing can run yet". In an implementation delivery the code can run. But reproducing an overwrite needs writing a temporary project, and `resources/agents/antagonist/behavior.md:9-13` says "You write nothing" and not to run a command that modifies the repository. One reader turns a data loss seen at a file and line into an observation, because no command showed it. Another fails it.
2. **"Those of the ticket" for an analysis delivery.** This delivery is the case. AC-04 to AC-09 are implementation criteria that cannot be met before any code, and your briefing had to write a separate C1 to C6. Under the ADR's own definition, one reader fails the ADRs on AC-05 and another finds nothing that applies.
3. **Which executor briefing.** `resources/skills/ticket-analyze/SKILL.md:27` sends a "new executor briefing carrying the points to change". The ADR does not say whether the contract is the first briefing, the latest or both.
4. **Pre-existing defects.** The ADR does not say whether a critical finding must be caused by the delivery. The linked-folder write at `templates.ts:60-63` would fail the delivery for one reader and be an observation for another.
5. **Unverifiable criterion.** `behavior.md:31-32` says "A criterion with no evidence is not a `PASS`". The ADR allows `WARN` or `FAIL` only for two causes. It also lacks the rule your briefing had to add: a criterion with nothing to judge is `PASS`.

**B. C5: a false claim in ADR 0033 (lines 37-38)**
- The claim is "a kept file keeps its entry, so `doctor` still reports it as edited".
- A recorded, unedited file behind a symbolic link is kept, and its content still equals the record.
- `doctor` reports "edited" only when content and record differ (`src/setup/layout.ts:167`), so it reports nothing for that file.

**C. Absent file behind a linked folder**
- Today, with `how-to -> ../shared` and `local.md` absent, `existsSync` is false and `copyFileSync` writes through the link, outside the project (`templates.ts:60-63`). `COPYFILE_EXCL` protects only the last path component.
- `ARCHITECTURE.md:9` says "absent, write and record". ADR 0033 line 36 and AC-07 say such a path is never written.
- If it is not written, none of `written`, `refreshed` or `kept` covers it, and nothing says it is reported.
- A project whose `.claude` is itself a link would then receive no workflow skills.

**D. C6: criteria that cannot be verified as written (`OVERVIEW.md`)**
- **AC-03, the command (line 38).** The raw file holds `grep -rn -E "APPROVED\|WARN" resources docs/workflow`. Run as written it prints nothing and exits 1, because under `-E` `\|` is a literal pipe. The unescaped form prints 107 lines. An agent reading the file would take the empty output as "no contradiction".
- **AC-03, the pass condition.** Even unescaped, grep gives no pass or fail. It also misses texts that use neither word, for example `resources/skills/delegate/SKILL.md:35`, "`Acceptance criteria` holds the 9 criteria". That line is exactly where ADR 0032 now needs the contract.
- **AC-07 (line 42).** "Nothing is written through a symbolic link" covers all of `setup`, which no temporary-project test can show. `deliverLocalSkills` (`src/setup/run.ts:173-177`) writes `.agents/skills/...` through `writeFileSync` with no link check, and in this repository `.agents` is a link to `.claude`. The criterion needs to name the paths it covers.

**Observations**
- A file copied by hand to the shipped text (the local mitigation in FIND-INT-093) keeps its old record, because `templates.ts:66` adopts only files with no entry. `doctor` then calls it edited, and the next release keeps it. The same happens if `setup` stops between the replacement and `writeRecordFile` (`run.ts:554-559`). Consider re-recording any file equal to the shipped one.
- ADR 0033 will read files it now only tests for existence. A recorded path that has become a folder or FIFO would fail or hang `setup` unless non-files are skipped, as `src/agents/seed.ts` does.
- A dangling link at a target already makes `copyFileSync` throw `EEXIST` today (`templates.ts:60-63`).
- Refresh is per file, so an edited `SKILL.md` can sit beside a refreshed `workflow-rules.md`, or a refreshed rule beside an edited briefing template, with no notice that they now disagree.
- `docs/workflow/enforcement-matrix.md:37` says `setup` writes "without overwriting". ADR 0033 makes that false, and no AC covers it.
- AC-04 points to `tests/agents-seed-refresh.test.ts`, whose setup cases cover only `maestro`. Only the history test reaches the antagonist, and it is skipped on a shallow clone.
- `docs/adr/README.md` still says "The next ADR is `0032`".
- `METHODOLOGY.md` asks that a second `setup` change nothing. ADR 0033's validation criteria do not test that after a refresh, and FIND-INT-092 already records a record rewrite.
- `delegate/SKILL.md` gives the Antagonist a temporary directory, while `behavior.md` says it writes nothing. Settling this would also help item A.1.

**Items to change**
1. ADR 0032: define "reproduced" for a read-only Antagonist when the code exists.
2. ADR 0032: define the contract for an analysis delivery and across correction rounds.
3. ADR 0032: say whether pre-existing defects count, and how to mark an unverifiable criterion or one with nothing to judge.
4. ADR 0033: correct the `doctor` claim.
5. ADR 0033: put the symbolic-link rule in the decision, or narrow it. Say what happens to an absent file behind a link and whether it is reported, and align `ARCHITECTURE.md:9`.
6. AC-03: fix the command and give it a binary pass condition, such as a named list of texts that a test checks.
7. AC-07: name the paths it covers.

VERDICT: CHANGES_REQUIRED
