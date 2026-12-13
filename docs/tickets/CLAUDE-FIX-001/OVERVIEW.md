# Overview

## Business context

Ticket 2 will run many delegations. It starts only after the review gate stops
rejecting deliveries for minor remarks.

## Problem

1. The Antagonist has no contract: any remark costs another round (FIND-INT-094).
2. `setup` never refreshes a delivered skill or template, so a corrected rule does
   not reach an installed project (FIND-INT-093).

## Goal

A delivery is rejected only for what was agreed before the work, or for a
critical finding, and that rule reaches installed projects.

## Scope

- `src/ticket/record-checks.ts`
- `resources/agents/antagonist/**`, `resources/skills/**`, `resources/templates/**`
- `src/setup/**`, `src/docs/init.ts`, `src/skills/project.ts`, `src/agents/delivered.ts`,
  `tests/**`
- `docs/**`, `package.json`, `package-lock.json`
- `.claude/agents/antagonist.md`, `.claude/skills/delegate/workflow-rules.md`, `.version-checksum.json`

## Non-scope

- The installed copies of this repository: `setup` runs in the main checkout after
  the merge.
- FIND-INT-081 (a worktree has no `skills-lock.json`).

## Acceptance criteria

| # | Criterion (binary) | How to verify |
|---|---|---|
| AC-01 | The delivered Antagonist definition states the rule of ADR 0032: contract, critical list, reproduced, `WARN` blocks nothing, `APPROVED` with no `FAIL` | read `resources/agents/antagonist/behavior.md`; test |
| AC-02 | The briefing template tells to carry the contract unchanged and that a `WARN` blocks nothing; so does the verdict rule of `docs/workflow/spec.md` | read both files; test |
| AC-03 | Each of the eleven texts listed below holds both phrases `unmet contract item` and `critical finding`, and the RF-02 row of `docs/workflow/enforcement-matrix.md` says that `setup` replaces unedited files | test that reads the eleven files |
| AC-04 | A never-edited earlier `antagonist/behavior.md` is replaced by `setup` | `tests/agents-seed-refresh.test.ts` |
| AC-05 | A recorded and unedited template, runbook or workflow skill file that differs from the shipped one is replaced, re-recorded and reported, unless AC-06 or AC-07 keeps it or it is a ticket template in the old docs layout, and a second run changes no delivered file and no `templates` or `projections` entry | test with a temporary project |
| AC-05b | With `.agents` linking to `.claude`, a recorded and unedited older workflow skill is replaced, and after two runs neither `setup` nor `doctor` reports it as kept or diverged, by the full path and by the already configured one | test with a temporary project |
| AC-06 | An edited or unrecorded delivered file (as ADR 0033 defines it) that differs, and any differing delivered file behind a symbolic link, is byte for byte unchanged and reported on every run, the already configured one included; the delivery writes nothing in the folder of a workflow skill with a separate projection source and lists that folder as kept on every run. In the old docs layout ticket templates are neither written, replaced nor listed | test with a temporary project |
| AC-07 | No template, runbook or workflow skill file is written outside the project by any part of `setup`, the skill projection included, and none is replaced when a symbolic link is in its path; a recorded projection destination that is a link stays a link | test with a temporary project, one with `docs/` linking outside and one with `.claude` linking outside |
| AC-08 | `ticket check` accepts `APPROVED` with `WARN` and fails it with `FAIL` | `tests/ticket-check-records.test.ts` |
| AC-09 | `npm run verify` passes, with the version bumped | command output |

The eleven texts of AC-03: `resources/agents/antagonist/behavior.md`,
`resources/skills/delegate/SKILL.md`, `resources/skills/delegate/workflow-rules.md`,
`resources/skills/ticket-analyze/SKILL.md`, `resources/skills/ticket-tdd/SKILL.md`,
`resources/skills/ticket-verify/SKILL.md`, `resources/templates/delegations/briefing.md`,
`resources/templates/AUDIT.md`, `docs/workflow/spec.md`,
`docs/workflow/operating-guide.md`, `docs/workflow/enforcement-matrix.md`.
