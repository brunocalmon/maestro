# 077 — Executor brief: two WARN of antagonist round 2

## Role

Executor. Clean session, model sonnet. You do not commit and you do not talk to the human.

## Task

Fix two defects of `guard-delegation-plan` and document the rest, in the worktree `/home/bcalmon/Projects/maestro-wt-phase6`.

1. In `src/guards/run.ts`, `APPROVAL` (line ~208) must also accept optional whitespace before an em dash, so `approved — go` and `approved—go` pass. Keep the other separators `, . ; :` directly after `approved` (no space), and keep `by|on|per` after whitespace. `approved-not`, `approved? no`, `approvedish`, `approved but not yet`, `approved (2026-01-01)`, `not approved` stay refused. Update `APPROVAL_WORDING` to say `—` may follow after spaces.
2. In `src/guards/ticket-state.ts`, `markdownLines`/`sections` must ignore a leading BOM (`﻿`) at the start of the text, so a heading on line 1 of a file with a BOM is found.
3. Documentation (en_US, same style as the text there): in `docs/workflow/enforcement-matrix.md` (row of `guard-delegation-plan`), `docs/workflow/spec.md` (line ~380), `docs/adr/0024-delegation-needs-recorded-plan.md` (lines ~39 and ~89): say that `—` may be preceded by spaces. In the matrix row's "Still gets through" add: a tool name `Task`; a namespaced type such as `maestro:executor`; a type in another letter case (`Executor`); `approved.NOT` (same class as `approved, but not yet`); an event that is malformed JSON or `null` (the hook fails, so the call goes through with a warning).

## Acceptance criteria

- `approved — go`, `approved—go`, `Approved — go` pass; `approved -- go`, `approved - go` are refused.
- A plan under `## Orchestration plan` on line 1 of `AUDIT.md` with a BOM is found.
- New tests in `tests/hooks-guard-delegation-plan.test.ts` (real git worktrees, no mocks) cover both, plus the refusals above. A test for the BOM goes where the current section tests are (find with Grep) if a unit test of the guard is closer than the hook test.
- `npm run verify` is green except the 5 known timing tests if they fail for lack of a recorded cycle; report exactly which fail.
- The three docs agree with the code and with each other.

## Context

Round 2 report: `docs/tickets/CLAUDE-KIT-001/delegations/076-antagonist-result.md` (the only record in that folder you may read). Round 1 fixes are in 075.

## Constraints

- Change files only with Edit and Write. Logs go to `mktemp -d`; do not delete recursively, leave temp paths and report them.
- Do not edit `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `doctor`. No commit, no push, no version bump.
- If a hook or permission blocks an action, stop and report; do not work around it, not even with another tool.
- Do not widen the scope: no other regex change.

## Verification

Run `npm run verify` and the new tests; paste the tail of the output in the result. Probe the five refusals and three passes with the installed hook script against a temporary repo if feasible.

## Expected output

A short report: files changed, tests added, verify result, probes, anything you could not do.
