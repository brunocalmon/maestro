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

- `resources/agents/antagonist/**`, `resources/skills/**`, `resources/templates/**`
- `src/setup/**`, `src/docs/init.ts`, `src/agents/delivered.ts`, `tests/**`
- `docs/**`, `package.json`, `package-lock.json`

## Non-scope

- `src/ticket/**`: the checks of `AUDIT.md` do not change.
- The installed copies of this repository: `setup` runs in the main checkout after
  the merge.
- FIND-INT-081 (a worktree has no `skills-lock.json`).

## Acceptance criteria

| # | Criterion (binary) | How to verify |
|---|---|---|
| AC-01 | The delivered Antagonist definition states the rule of ADR 0032: contract, critical list, reproduced, observations, nine `PASS` | read `resources/agents/antagonist/behavior.md`; test |
| AC-02 | The briefing template tells to carry the contract unchanged and to return observations before the verdict line | read `resources/templates/delegations/briefing.md`; test |
| AC-03 | Each of the nine texts listed below holds both phrases `unmet contract item` and `critical finding` | test that reads the nine files |
| AC-04 | A never-edited earlier `antagonist/behavior.md` is replaced by `setup` | `tests/agents-seed-refresh.test.ts` |
| AC-05 | A recorded and unedited template, runbook or skill file that differs from the shipped one is replaced, re-recorded and reported, and a second run changes nothing | test with a temporary project |
| AC-06 | An edited or unrecorded file that differs is byte for byte unchanged and reported on every run, the already configured one included | test with a temporary project |
| AC-07 | No template, runbook or workflow skill file is written outside the project by any part of `setup`, and none is replaced when a symbolic link is in its path | test with a temporary project, one with `docs/` linking outside |
| AC-08 | `src/ticket/` is unchanged | `git diff main --stat -- src/ticket` is empty |
| AC-09 | `npm run verify` passes, with the version bumped | command output |

The nine texts of AC-03: `resources/agents/antagonist/behavior.md`,
`resources/skills/delegate/SKILL.md`, `resources/skills/delegate/workflow-rules.md`,
`resources/skills/ticket-analyze/SKILL.md`, `resources/templates/delegations/briefing.md`,
`resources/templates/AUDIT.md`, `docs/workflow/spec.md`,
`docs/workflow/operating-guide.md`, `docs/workflow/enforcement-matrix.md`.
