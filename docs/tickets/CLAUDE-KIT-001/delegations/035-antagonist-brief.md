## Role

Antagonist. Read-only. Assume the artifact has defects until the evidence says otherwise. You have no earlier context.

## Task

Review the texts that `maestro setup` delivers to a user's project. Automated tests check that the files arrive; nothing checks what they say.

## Acceptance criteria

Give each criterion `PASS`, `WARN` or `FAIL`, with evidence (file and line).

1. Completeness: what `docs/workflow/spec.md` requires of these agents, skills, templates and runbooks is there.
2. No text contradicts the spec.
3. The delivered texts do not contradict each other (statuses, roles, who writes what, gates, round limits).
4. Every path, file name, skill name, command and format they name exists as delivered or is clearly created by a step.
5. Edge cases and failure modes: an agent following the steps is not left stuck, or free to do harm, when something is missing or fails.
6. No overlap or regression: the instruction block does not duplicate or fight the hooks, the other blocks or the skills.
7. Portability: every text reads correctly in a project that never saw this repository.
8. Honesty about enforcement: no text claims a restriction is enforced when it is only an instruction.
9. Safety: destructive or outward-facing actions (worktree removal, merge, deploy, ticket changes, secrets) are properly gated.

## Context

The artifact:
- `resources/skills/delegate/`, `resources/skills/ticket-init/`, `ticket-analyze/`, `ticket-tdd/`, `ticket-verify/`
- `resources/agents/` (maestro, executor, antagonist)
- `resources/templates/`, `resources/how-to/`
- the `workflow` block: `buildWorkflowBlock` in `src/extensions/router.ts` (the other blocks are in the same file; hooks are in `resources/hooks/`)

Reference: `docs/workflow/spec.md`.

Already known, do not count against the verdict: spec §5.7 says the Executor creates the worktree while `ticket-init` has the Maestro do it (a question for the human); agent tool restrictions were never exercised in a live session; projects that already have the older files keep them.

## Constraints

Write nothing: no file, commit or record. Do not read anything under `docs/tickets/CLAUDE-KIT-001/delegations/` other than this briefing, nor `docs/tickets/CLAUDE-KIT-001/AUDIT.md`. Do not run `maestro setup`.

## Verification

Only commands that do not modify the repository: reading, searching, `git log`, `git diff`.

## Expected output

The table of the 9 criteria, then the items to change, each with severity (`FAIL` or `WARN`), file, line and a concrete fix, worst first. At most 60 lines. Last line: `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`.
