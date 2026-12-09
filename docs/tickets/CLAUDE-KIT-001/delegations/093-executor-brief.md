## Role

Executor. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Tests first where a test applies (read `tests/workflow-block.test.ts` and the tests of the skills: add the failing assertion, see it fail, then edit the text).

## Task

Wire the new commands (`maestro ticket init|progress set|status|check`, delivered in `src/ticket/` under `docs/adr/0027-maestro-ticket-and-progress-index.md`; read the ADR and the section "Ticket commands" of `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`) into the instructions, so the agent calls the tool instead of doing it by hand. Pattern to follow: how the task life cycle was wired in the previous delegation (look at `git show 40500a1 --stat` and `git show d2b5b74 --stat` for the files touched, and the existing text on `maestro task`):

1. Rules block in `src/extensions/router.ts` (and the rules file, wherever the Wayfinder format is defined: search for "Wayfinder"): the Wayfinder block and the next-session prompt at the end of a session or phase are printed by `maestro ticket status`; the agent runs it and pastes the result, adding the decision text only; `maestro ticket progress set` when a phase changes state; `maestro ticket check` before a phase gate and before `gh pr ready`. State what the tool does and does not enforce (it cannot force the agent to call it).
2. `resources/skills/ticket-init/SKILL.md`: after `maestro task open` (step 4), step 5 and the recording of the mode in step 7 become `maestro ticket init --ticket <id> --mode <mode>` run in the worktree (state each `OK` or `FAIL` to the human, stop at a `FAIL`); the `.env` check and the grilling stay with the agent; also the resume case.
3. `resources/skills/ticket-verify/SKILL.md`: run `maestro ticket check` before the PR is made ready and fix every `FAIL`, report every `WARN` to the human; run `maestro ticket progress set` when a phase closes; the end-of-phase handoff uses `maestro ticket status`.
4. `resources/skills/delegate/SKILL.md` and `resources/templates/delegations/briefing.md` only if they mention the Wayfinder or the next-session prompt.
5. `resources/agents/maestro/behavior.md`: the same rule in its own words, short.
6. `docs/workflow/spec.md`, `docs/workflow/enforcement-matrix.md` and `docs/README.md` (a short paragraph, the enforcement row: what is deterministic and what is only instruction), and a short section "Ticket commands" in `docs/workflow/task-life-cycle.md` or a new `docs/workflow/ticket-commands.md` with the mermaid flow of the ADR (pick one, link it from the README).
7. The templates under `resources/templates/` only if `INDEX.md` or `NEXT-SESSION.md` need the delimiter or a `PROGRESS.yaml` mention (check what `ticket init` copies; do not duplicate what the tool creates).
8. ADR 0027: add a section "Implementation notes" with the seven choices the executor of 092 made where the ADR was silent (list in `docs/tickets/CLAUDE-KIT-001/delegations/092-executor-result.md`), status stays PROPOSED.
9. `docs/tickets/CLAUDE-KIT-001/FINDINGS.md` and `docs/findings/internal/FIND-INT-018-*.md` (if the file exists): FIND-INT-018 becomes "delivered in Phase 7 (`maestro ticket status`), pending review", with the evidence (ADR 0027, tests); the FOLLOW-UP "structured progress index (PROGRESS.yaml)" likewise. Do not mark anything `fixed`: the human reviews.

## Constraints

No code under `src/ticket/` or `src/task/` changes (if you find a bug there, report it, do not fix it). Do not touch `guard-destructive`. No claim of enforcement that does not exist. Version bump with `npm version patch --no-git-tag-version` only if a packaged resource changed (the skills and the rules block are packaged: yes). Do not commit or push: the maestro commits. No Co-Authored-By trailer. Temporary files only in the directory printed by `node dist/cli.js task tmp new --label 093-work`; never `mktemp -d`.

## Verification

`npm run verify` exit 0, every relative link added resolves, every command and flag the texts cite exists in `node dist/cli.js ticket --help` (check by running it), `git status` shows only the intended files.

## Expected output

At most 30 lines: files changed and the one-line rule added in each, the tests added (name, red then green), what you did not do and why, the final `npm run verify` and the version.
