All paths are under `/home/bcalmon/Projects/maestro-wt-fix001`. I did not run `npm run verify`, the tests or `setup`. `git status --short` printed nothing.

One breach to report: a grep over `docs/tickets/CLAUDE-FIX-001/*.md` also matched `AUDIT.md`, which the briefing excludes. It printed one line (`AUDIT.md:10`, an orchestration plan row). I did not use it.

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Completeness of requirements | WARN | Neither `docs/adr/0033-setup-refreshes-unedited-templates.md`, the ticket requirements and architecture, nor AC-05 covers the `projections` record of a refreshed skill (finding F1). `src/skills/project.ts` is not in the OVERVIEW scope. |
| 2 | Granularity and precision of the ADRs | WARN | C1: the Decision at ADR 0033:32-34 holds two rules that can be changed independently: never write outside the project (also covers absent files, `createLayout` and `docs init`), and when to replace an existing file. This is a judgement call. ADR 0032 holds one decision. |
| 3 | Contracts, schemas and payloads | PASS | ADR 0032's table with a `Result` column, observations list and verdict line are accepted by `judge()` in `src/ticket/record-checks.ts`, so C2 holds. ADR 0033 states the result type and leaves the record entry form unchanged. The missing projection record is counted under 4 and 6. |
| 4 | Concurrency, idempotency, consistency | FAIL | F1: after a refresh, `templates` and `projections` in `.maestro/install.json` disagree about the same file, and later runs never reconcile them. |
| 5 | Edge cases and failure modes | WARN | C4 holds as written (edited, unrecorded and linked files are kept). The layout `.agents -> .claude`, where a delivered skill is also a projected one, is not covered (F1). |
| 6 | Regression risk and overlaps | FAIL | F1, a broken upgrade. |
| 7 | Methodological conformance | WARN | C5 is unmet (F2). The mixed Decision of item 2 also goes against one ADR per decision. |
| 8 | Testability without mocks | PASS | ADR 0033 and the ACs call for tests on real temporary folders, and F1 can be tested the same way. Nothing needs a mock. |
| 9 | Traceability and acceptance criteria | PASS | C6: AC-01 to AC-09 are each binary, by reading, a test, a `git diff` or `npm run verify`. The coverage gap is counted under 1. |

**F1. Refreshing a workflow skill leaves its projection record stale (reproduced by scenario)**

Present state, from commands in `/home/bcalmon/Projects/maestro`:
- `ls -ld .agents` shows `.agents -> .claude`, so `.agents/skills` is `.claude/skills`.
- `delegate`, `ticket-analyze`, `ticket-tdd` and `ticket-verify` are recorded in `projections`, and each recorded checksum matches the folder now (for example `delegate` 890ca910).
- Their files are also recorded in `templates`, and each file matches its entry (for example `delegate/SKILL.md` 55d0200d), while the shipped text differs (f376785f). Under ADR 0033 they will therefore be refreshed.

What happens after the refresh:
- `deliverTemplates` changes `.claude/skills/delegate/`, but not the `projections` entry.
- `src/skills/project.ts:88-91` then finds `destChecksum !== known`. It reports the skill as kept and records the old checksum again, although source and destination are the same folder.
- In the already-configured path, projection runs before delivery (`src/setup/run.ts:372-373`), so the report starts on the second run. In the full path, delivery runs first (`run.ts:554`, then `:565`), so it starts at once.
- Every later `setup` prints "projected skills kept (local copy diverged from the projection)". `doctor` warns "projected skill diverged from the source" (`divergentProjections` in `src/setup/layout.ts`, and `src/doctor/maestro.ts:45`). Nobody edited anything.

ADR 0028's wrong-`FAIL`/`OK` clause does not literally cover a wrong `WARN`. I count this as a broken upgrade, and this repository meets it on the `setup` planned after the merge. AC-05 could pass in a plain temporary project while this happens.

**F2. A claim about the present code is false (C5)**

ADR 0033:40 says "Copies projected from these to another tool's folder keep their own rule." The only skill projection I found goes the other way: from `.agents/skills` into `.claude/skills` (`src/targets/claude-code.ts:30-31`, `run.ts:185-187`). So the delivered skill folders are projection destinations, not sources. This wrong premise is what hides F1.

**Items to change**
1. ADR 0033: decide how a refresh and the projection rule share a skill folder. A delivered skill folder must not be reported as diverged after `setup` itself refreshed it, including when `.agents` links to `.claude`.
2. Add `src/skills/project.ts` to the scope, and name it in the architecture page.
3. Add an acceptance criterion with a real-folder test: a project with `.agents -> .claude` and a recorded, unedited, older workflow skill. After two `setup` runs, neither `setup` nor `doctor` reports it as kept or diverged. Cover the already-configured and full paths.
4. ADR 0033:40: replace the sentence with the real direction of projection.
5. ADR 0033:32-34: keep one decision in the Decision sentence. Move the outside-the-project rule to its own ADR, or restate both as a single rule.

**Observations** (these lower no criterion)
- ADR 0032: "broken install or upgrade" is not defined, and a wrong `WARN` is not listed. Two readers could rank F1 differently.
- ADR 0032's validation says no delivered text may contradict the rule, but AC-03 only checks that two phrases are present.
- `resources/skills/ticket-tdd/SKILL.md:27` and `ticket-verify/SKILL.md:42` speak of "9 criteria you declare", and neither is among the nine texts of AC-03. `resources/skills/delegate/SKILL.md:35` and `docs/workflow/spec.md:391` say the Antagonist's `Acceptance criteria` holds the 9 criteria, which needs to make room for the carried contract.
- `docs/workflow/spec.md:301` gives the output as the table and the verdict line, with no observations list.
- The RF-02 row of `docs/workflow/enforcement-matrix.md:37` is in ADR 0033's validation but in no acceptance criterion.
- AC-07 covers files. The docs layout can still create folders or READMEs through a linked `docs/` unless that writer is covered too, so the test should assert on both.
- A `.claude` that links to another folder inside the project is never refreshed, because there is a link in the path. The Consequences mention only a link that leads outside.
- ADR 0033 AC-05's "a second run changes nothing" would be clearer as "no file and no record entry", as the ADR's validation puts it.

VERDICT: CHANGES_REQUIRED
