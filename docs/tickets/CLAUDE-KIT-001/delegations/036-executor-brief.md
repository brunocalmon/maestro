## Role

Executor. You edit texts that `maestro setup` delivers to a user's project, to fix the defects below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

Fix every item. `sk/` is `resources/skills/`. Keep each fix short; these texts are read by agents and every line costs context.

1. Worktree cleanup (`workflow` block in `src/extensions/router.ts`, `resources/agents/maestro/behavior.md`, and the shared rules `sk/delegate/workflow-rules.md`): define what a transition is (a ticket's PR, or a phase's PR where the project splits a ticket, is merged). Remove the old worktree directly only when all hold: the merge is confirmed, the tree is clean, no commit is unpushed, no ignored file such as `.env` exists only there, and nothing scheduled still uses it. Otherwise ask. Create the next worktree only when the next ticket or phase is already agreed, from the up-to-date default branch. In a project with no PR (`local` mode), the merge is the human's confirmation that the work is delivered.
2. `sk/ticket-init`: before creating the worktree, check that the kit files it needs (`docs/_template/`, `.claude/skills/`, `.claude/agents/`, `how-to/`) are tracked on the default branch; if not, stop and have the human either commit them or run `maestro setup` inside the new worktree. Add an `.env` step: tell the human the new worktree has none, check that `.env` is ignored, never read it.
3. Commits (shared rules, and the steps that need it): the Maestro commits code and wiki on the ticket branch when a step closes, unless the project's own instructions say otherwise; push and draft PR only in `full` mode, after telling the human; never commit or push to the default branch. Records written after the merge go to a follow-up branch and PR that the human approves.
4. `sk/ticket-verify`: set `status: IMPLEMENTING` before handing back to `ticket-tdd`.
5. `BLOCKED` (shared rules, `resources/templates/INDEX.md` if needed): record the previous status in `LOGBOOK.md`; restore it only on the human's word. A wrong contract found after approval goes back to `status: ANALYSIS` on the human's word.
6. `sk/ticket-verify` closing: in `full`, only after the merge; show the tracker comment and get approval before posting or moving the ticket; with no tracker access, hand the text to the human.
7. `sk/ticket-verify`: record the evidence before the antagonist reviews it; require `APPROVED` (or a skip or override as in the rules) to leave draft and in the exit criterion; say what `CHANGES_REQUIRED` leads to.
8. `resources/agents/executor/behavior.md`: never push, merge, deploy, change shared data or the tracker unless the briefing says so; never read or print secrets (also in the antagonist's). `sk/delegate`: the briefing states which outward actions are allowed.
9. `sk/ticket-init` and the block: use the repository's default branch, not a hard-coded `main`; check it against its remote counterpart when there is a remote, and skip that check when there is none.
10. `resources/templates/AUDIT.md`: round heading names the delivery (analysis, implementation, verification); the limit of 3 is per delivery.
11. `grilling` and `tdd` are skills installed from elsewhere, and the agents may have no `Skill` tool: give the path `.claude/skills/<name>/SKILL.md` to read, and say what to do if it is absent.
12. A runbook still holding `<...>` placeholders counts as missing. Say how a variable reaches the shell without being printed (`how-to/`).
13. `resources/how-to/local.md`, `docker.md`: do not claim `.env` is in `.gitignore`; say to check it.
14. Shared rules: the antagonist's read-only is an instruction; nothing enforces it.
15. Block: "the Wayfinder block (not the `wayfinder` skill)".
16. `docs/workflow/enforcement-matrix.md`: the rows RF-28, RNF-07, RNF-11 and RNF-15 may say that no session receives `behavior.md`. Check `src/agents/project.ts` and correct only what the code shows to be stale.

## Acceptance criteria

- Each of the 16 items is fixed, or reported as not fixed with the reason.
- No new contradiction with `docs/workflow/spec.md` (RF-01, state machine, RNF-03) or between the delivered texts.
- The block stays short and has no finding ids, ticket ids or other references to this repository.
- Tests still pass and cover the changed wording of the block; one new patch version; `npm run verify` exits 0.

## Context

Delivered texts: `resources/{skills,agents,templates,how-to}` and `buildWorkflowBlock` in `src/extensions/router.ts` (test: `tests/workflow-block.test.ts`). Do not change who creates the worktree (an open question). `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only these items. Do not edit `docs/workflow/spec.md`, this repository's `AGENTS.md`, `CLAUDE.md`, `.claude/` or `.maestro/`. Do not run `maestro setup` on this repository or `$HOME`. No global installs. Do not commit or push. Report out-of-scope problems.

## Verification

`npm run verify` in the foreground, redirected to a scratchpad file; read the end. `git status --short`.

## Expected output

At most 30 lines: each item with fixed or not, test counts, choices you made, out-of-scope problems.
