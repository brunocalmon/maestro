## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

1. Add a `workflow` instruction block that `maestro setup` writes to the shared instructions next to `router`, `config-language-rule` and `hooks-fallback`.
2. Rewrite `resources/agents/maestro/behavior.md`, and `description.md` where it conflicts, for the three-agent workflow.
3. Fix `resources/templates/adr/000-index.md`, and the workaround for it in `resources/skills/ticket-init/SKILL.md`.

## Acceptance criteria

Block:
- Minimal behavioral rules only, as a fallback: nothing that a hook already enforces, and no copy of what the skills say at length; point to the skills.
- It states: phase transitions are mechanics, done directly (remove the merged worktree, create the next one, give the standard command), and only real findings are brought to the human (`docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`, rule 13); local `main` must equal `origin/main` before a worktree is created; every closed session or phase ends with the Wayfinder block and a next-session prompt (format in `resources/skills/delegate/workflow-rules.md`).
- It does not contradict the skills, the spec or the other blocks, and reads correctly in a project that never heard of this repository (no finding ids, no ticket ids of this repository).
- `setup` writes it once, a second run does not duplicate it, and `doctor` expects it.

Maestro agent texts:
- Claude Code only, three agents (maestro, executor, antagonist), per spec decisions D10 and D11: no external CLI route, no ad-hoc agents or profiles.
- Keep what is still true: plan and explicit approval before execution, model sized to the slice, `required` and `suggested` configuration, context window, one voice to the person.
- Mention the workflow skills and that the antagonist is mandatory by default.

ADR index template:
- A ticket's `adr/` folder holds only `000-index.md`; the format file is at `docs/_template/adr/0001-decision-template.md`. Links work both in `docs/_template/adr/` and in `docs/<ticket>/adr/`, or the text says which path to use without a broken link.

Tests and release:
- Tests cover the new block (written, not duplicated, expected by `doctor`).
- One new patch version; `npm run verify` exits 0.

## Context

Block list: `src/setup/layout.ts` (`SHARED_INSTRUCTION_BLOCKS`). Block builders: `src/extensions/router.ts`. Spec: `docs/workflow/spec.md` (D10, D11, §5.2 to §5.5). `.maestro/subagents/maestro/behavior.md` in a project is seeded additively from `resources/agents/maestro/`, so existing projects keep their text; report this, do not change the policy. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only this scope. Do not edit this repository's `AGENTS.md`, `CLAUDE.md`, `.claude/` or `.maestro/`. Do not run `maestro setup` on this repository or on `$HOME`; only against temporary directories. No global installs. Do not commit or push. Follow the style of the surrounding code. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a scratchpad file, read the end). `git status --short`.

## Expected output

At most 30 lines: files changed, the full text of the new block, each acceptance criterion not met or partly met, test counts, choices where the spec was silent, out-of-scope problems found.
