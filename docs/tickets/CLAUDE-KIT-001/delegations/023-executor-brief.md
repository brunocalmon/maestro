## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-phase3`
(branch `feat/claude-kit-phase3`). You have no memory of earlier work. You edit and create
files in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.
The one exception is `git mv`, only to archive FIND-INT-007.

## Task

1. **ADRs 0010–0017** (`docs/adr/`, already moved there): replace the stubs with full ADRs.
   Source: `docs/workflow/spec.md` (§9 gives the motivation of D10–D17) and the sections it cites.
   Keep the numbers and file names. The title of 0014 is wrong: D14 is the post-merge Sentinel
   (spec §7.7), not an "enforcement sentinel". Titles use `# ADR NNNN — <title>`.
2. **ADR 0018**: rewrite into the same format without changing what it decides.
3. **ADR 0019** (new): the antagonist is mandatory by default and a project can make it optional
   in `.maestro/config.yaml` (`docs/tickets/CLAUDE-KIT-001/QUESTIONS.md`, Q7). What gates apply when it is
   skipped is open (Q14 in the same file): say so, do not decide it.
4. **ADR 0020** (new): ADR location and format (Q9, Q10). It amends the location in D9.
5. **`docs/adr/README.md`** (new): the index of the project's ADRs; the numbering rule (one
   sequential `NNNN` series; 0010–0018 keep their numbers); the format and status values; the
   design (`D-N`) ↔ spec (`D`) ↔ ADR mapping from spec §9.
6. **`docs/tickets/CLAUDE-KIT-001/adr/000-index.md`**: a table `ID | Title | Status | Scope/Component | Link`
   linking to `../../adr/`. Keep the status sync rule. Remove statements that are no longer true.
7. **`docs/workflow/enforcement-matrix.md`** (new): one row for every RF-01…RF-28 and RNF-01…RNF-15.
   Keep what is **enforced today** separate from what is **planned**:
   - today: `hook` (blocks), `check` (deterministic verification), `guidance` (text only, nothing
     enforces it) or `none`. Every `hook` or `check` cites the repository file that does it, after
     you read that file. State when a hook covers only part of the requirement.
   - planned: `hook`, `check`, `skill` or `not covered`, with the phase of building the kit.
   Phases and the starting table are in the task prompt (Portuguese, read-only):
   `/home/bcalmon/distrobox/dev-env/Documents/fluff/agentic-workflow-spec/prompts/maestro-claude-workflow-kit.md`
   (phase 3 starts near line 320, phases 4–9 and global criteria are about lines 347–535).
   Correct the starting table with what the code shows. A requirement that no phase delivers is
   `not covered`.
8. **Wiki** (`docs/tickets/CLAUDE-KIT-001/`): `REQUIREMENTS.md` links the spec for RF/RNF and transcribes,
   in English, the acceptance criteria of phases 1–9 and the global ones from the task prompt;
   `ARCHITECTURE.md`, `REFERENCES.md`, `INDEX.md`, `OVERVIEW.md` state what is true now (spec in
   `docs/workflow/`, ADRs in `docs/adr/`). Also `docs/README.md`, outside any generated block.
9. **Findings.** FIND-INT-007: the convention is now in spec §5.1; mark it fixed, `git mv` its file
   to `docs/findings/archived/`, update its row in `FINDINGS.md`. FIND-INT-009: record in its file and
   row that the numbering rule is applied and that only the comment in `src/extensions/router.ts`
   remains; it stays open.

## Acceptance criteria

1. Each ADR 0010–0020 has the six fields as `##` sections: `Context`, `Options evaluated`,
   `Decision`, `Consequences / trade-offs`, `Validation criteria`, `Contracts and payloads`
   (`Not applicable` plus the reason is allowed), and also `## Status`.
2. Every ADR is `PROPOSED` in its front matter, its `## Status` section and both index tables.
3. No claim without a source. Under `Options evaluated`, list only alternatives a source records
   (including what the decision replaced); where the sources record no alternative, say that.
4. The matrix has 43 requirement rows; every "today" `hook` or `check` cites an existing file.
5. Documents are in English. No product name of another IDE or agent tool and no local model name
   in `docs/workflow/` or `docs/adr/`; ADR 0010 may name the excluded categories in general terms.
6. Every relative link in the files you touched resolves.
7. Wiki pages keep their front matter; set `updated: 2026-12-07` on pages you change.

## Context

- Read first: `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md` (front matter, ADR status),
  `QUESTIONS.md` (Q7–Q14), `AUDIT.md` ("Orchestration plan — Phase 3").
- Settings described as `config.yaml` keys do not exist yet. Do not invent key names.
- Code to check for the matrix: `resources/hooks/`, `resources/agents/`, `src/`, `scripts/`,
  `.github/workflows/ci.yml`, `.claude/settings.json`, `.maestro/config.yaml`.

## Constraints

- Do not edit `LOGBOOK.md`, `AUDIT.md`, `QUESTIONS.md`, `METHODOLOGY.md`, `delegations/`,
  `docs/workflow/spec.md`, the SVGs, or anything under `src/`, `resources/`, `scripts/`, `tests/`.
- `FINDINGS.md`: only the rows of FIND-INT-007 and FIND-INT-009.
- Do not install anything. Do not run `maestro setup` or a documentation generator.
- Temporary files go in a scratch directory outside the repository.
- If sources contradict each other, report it under Notes. Do not decide it.

## Verification

Run and include trimmed output: a script check of relative links in every file touched; a count of
requirement rows in the matrix; a check that each ADR has the seven headings; `git status --short`.

## Expected output

Markdown with these headings, in order: `## Summary`, `## Verification`,
`## Notes` (conflicts, gaps, anything for the maestro to decide; `none` if none).
