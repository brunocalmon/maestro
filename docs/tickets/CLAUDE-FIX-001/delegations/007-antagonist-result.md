Repository: `/home/bcalmon/Projects/maestro-wt-fix001`. Paths below are relative to it.

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | PASS | The contract sets no completeness item beyond C1 to C6, which are judged below. |
| 2 | Granularity and precision of the ADRs | PASS | C1 is met. Each ADR has one decision: the first sentence of the Decision in ADR 0032, `docs/adr/0033-setup-refreshes-unedited-templates.md:38-41`, and `docs/adr/0034-skill-projection-writes-like-the-delivery.md:33-35`. The bullets only elaborate it. The gap in the 0034 sentence is counted under 4. |
| 3 | Rigor of contracts, schemas and payloads | PASS | C2: ADR 0032 keeps the nine criteria and `APPROVED` only with nine `PASS`. An `-` list of observations does not affect `judge()` in `src/ticket/record-checks.ts`, and `git diff main --stat -- src/ticket` is empty. C3: "contract", "unmet", "critical finding" and "reproduced" are each defined. C5: the claims checked against the code hold. `deliverTemplates` never overwrites, the projection does not look for links in the destination (`src/skills/project.ts:69-99`), `deliverLocalSkills` writes unconditionally (`src/setup/run.ts`), and `.agents -> .claude` is tracked here as a link. |
| 4 | Concurrency, idempotency and data consistency | WARN | C4 for ADR 0034 is unmet in the text (details in item 1 below). ADR 0033 itself meets C4 (lines 38-41 and 63-66). |
| 5 | Edge cases and failure modes | PASS | ADR 0033 lines 47-68 cover separate, linked and same-folder sources, the old layout, dangling links, non-regular files and folders resolving outside the project. C4's link case is met there. The other cases I found are observations. |
| 6 | Regression risk and overlaps | PASS | I reproduced no broken install or upgrade. Nothing could be run against new code, because there is none yet. |
| 7 | Methodological conformance | PASS | There is one ADR per decision, and tests are planned on real temporary folders without mocks, as the ticket's `METHODOLOGY.md` asks. |
| 8 | Strict testability without mocks | PASS | The validation criteria of 0033 and 0034 need only temporary folders, links and records. An "older unedited" file can be made by writing content and recording its checksum. |
| 9 | Traceability and acceptance criteria | WARN | C6 is unmet for AC-06, which cannot pass as written with the planned design (item 2 below). |

**Items to change**

1. **ADR 0034, lines 33-41 and 53-59: an edited or unrecorded copy is not protected by the decision.**
   - "A copy it may write" is defined only by being separate from the source, inside the project for creation, and free of links for replacement.
   - Scenario: `.claude/skills/x` is a plain folder inside the project that the person edited, and `.agents/skills/x` differs. The sentence allows replacing it, and an implementation that does so loses the edit.
   - Today's guard is `src/skills/project.ts:88-93`, before the `rmSync` at line 95. The ADR mentions it only as present behaviour (Context, lines 18-19). No validation criterion tests an edited or unrecorded copy.
   - Fix: state in the Decision that only a recorded, unedited copy is replaced, and add that test.
   - Also say which list such a copy goes to. The code puts it in `kept`, while line 40 says a copy the projection may not write is `skipped`.

2. **AC-06, `docs/tickets/CLAUDE-FIX-001/OVERVIEW.md:43`: the files it covers are not named.**
   - It says "An edited or unrecorded file that differs ... is byte for byte unchanged and reported on every run".
   - Scenario: edit `.claude/skills/maestro-extension-creator/SKILL.md` and run `setup`. `deliverLocalSkills` (`src/setup/run.ts`, "Same-content overwrite every run") overwrites it. ADR 0034 lines 49-51 say that writer is not changed. A tester taking AC-06 literally fails it; one reading it as delivered files passes it.
   - Fix: say "delivered file" as ADR 0033 lines 43-45 define it, or bring the bundled skill under the rule. In AC-05 (line 41), "skill file" should likewise read "workflow skill file".

**Observations** (they lower no criterion; all from reading, none run)

- Pre-existing: `deliverLocalSkills` overwrites an edited `maestro-extension-creator` on every run and writes through links.
- Old docs layout: `docs migrate` rewrites only Markdown and YAML (`MD_LIKE`, `src/docs/migrate.ts:28`), not `.maestro/install.json`. The moved `docs/tickets/_template/*` files would therefore have no record and never be refreshed, while the old entries would point at missing files. "Wait for `docs migrate`" in ADR 0033 line 58 suggests otherwise.
- ADR 0033 lines 51-52 do not say whether existing `templates` entries in a folder with a separate source are kept or dropped. If kept, `doctor` would report them as edited once the projection updates the copy.
- An empty `.agents/skills/<workflow skill>` folder counts as a separate source, so that skill would not be installed.
- "Path resolves inside the project" is not defined for a dangling parent link.
- ADR 0034 does not say whether a dangling destination link counts as creation or replacement; `existsSync` is false for it (`src/skills/project.ts:72`).
- ADR 0034 does not say whether a linked copy that already equals the source is listed as skipped on every run.
- `directoryChecksum` ignores empty folders and file modes, so those edits go unnoticed (pre-existing).
- The ticket's `RF-02` shares its ID with the different `RF-02` row of the enforcement matrix, and the acceptance criteria cite no requirement IDs.

`git status --short` was empty. The `grep` for `APPROVED|WARN` under `resources` was run. `npm run verify` and the tests were not run. I changed nothing.

VERDICT: CHANGES_REQUIRED
