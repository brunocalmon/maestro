## Role

Antagonist. Read-only. Assume the artifact has defects until the evidence says otherwise. You have no earlier context.

## Task

A first review found the defects listed under Context in texts that `maestro setup` delivers to a user's project. The texts were changed. Judge whether each defect is gone and whether the changes introduced new ones.

## Acceptance criteria

Give each criterion `PASS`, `WARN` or `FAIL`, with evidence (file and line). `FAIL` means a user would be harmed or an agent left stuck or contradicted; wording preferences are not findings.

1. Completeness against `docs/workflow/spec.md`.
2. No contradiction of the spec.
3. The delivered texts agree with each other.
4. Every path, command and name they use exists or is created by a step; the commands work as written.
5. Edge cases and failure modes.
6. No overlap or regression.
7. Portability to a project that never saw this repository.
8. Honesty about enforcement.
9. Safety of destructive or outward-facing actions.

## Context

Read `git diff 70654ff -- resources src/extensions` and, where needed, the full files. Reference: `docs/workflow/spec.md`.

Defects to confirm gone: (1) undefined "phase transition" removing a worktree without checks; (2) a new worktree lacking untracked kit files; (3) no commit or push step; (4) `ticket-verify` handing back to `ticket-tdd` in a rejected status; (5) no exit from `BLOCKED` or return to analysis; (6) tracker changes without confirmation or merge; (7) evidence reviewed before written, `APPROVED` not required; (8) no limits for executor and antagonist; (9) hard-coded `origin`/`main` stopping a project with no remote; (10) unclear round limit; (11) unreachable `grilling`/`tdd` skills; (12) placeholder runbooks; (13) unverified claim that `.env` is ignored; (14) read-only stated as enforced; (15) "Wayfinder" colliding with a skill.

Already known, do not count: who creates the worktree (spec §5.7); agent tool restrictions and the missing `Skill` tool never tried in a live session; existing projects keep older files.

## Constraints

Write nothing. Do not read anything under `docs/tickets/CLAUDE-KIT-001/delegations/` other than this briefing, nor `docs/tickets/CLAUDE-KIT-001/AUDIT.md`. Do not run `maestro setup`.

## Verification

Only commands that do not modify the repository.

## Expected output

The table of the 9 criteria, then remaining or new items with severity, file, line and a concrete fix, worst first. At most 35 lines. Last line: `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`.
