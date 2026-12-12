## Role

executor

## Task

Four items. Tests first (red, then green) for every change in `src/`.

**1. `setup` refreshes a seeded agent text that was never edited** (FIND-INT-035, FIND-INT-071).
- `seedAgentDefaults` (`src/agents/seed.ts`) never overwrites, so a project keeps the texts of its first setup, and the generated `.claude/agents/*.md` carry them.
- A file under `.maestro/subagents/<agent>/` that the person never edited is replaced by the current delivered text, and `setup` reports it. An edited file is kept, and `setup` reports that it differs from the delivered one.
- Existing projects have no record of what was seeded. A file equal to **any** previously delivered version counts as never edited (take the earlier versions from `git log` of `resources/agents/`). This repository's `.maestro/subagents/maestro/behavior.md` is the real case: check it against your list and say which way it falls. When in doubt, keep the file.
- The generated `.claude/agents/<agent>.md` follows the refreshed text under the existing projection rules; do not weaken how an edited generated file is treated.
- Not the redesign of the RFC ("Agents": `.maestro/agents/`, `maestro agents sync`): that is a later ticket.

**2. A skill name clash must not abort the whole set** (FIND-INT-073), **only if the change is small**. Today `installSkills` writes nothing when one not-recorded directory has the name of a source skill. Wanted: that skill is skipped, left untouched and reported; the others install. No other part of FIND-INT-073. If it is not small (roughly more than 40 changed lines in `src/`), do not do it and say why.

**3. MCP `setup` must not report success on refusal.** `executeSetup` (`src/mcp/tool.ts`) returns a success-shaped result when `runSetup` returns an exit code other than 0. Return the error shape with the report text.

**4. The ADR origin rule starts at a configured number** (human decision, 2026-12-12).
- `ticket check` step K1 warns for every ADR of the ticket that cites no RFC or discussion. Add the optional key `workflow.docs.adr_origin_from` (a positive integer): K1 ignores ADRs whose file number (`NNNN-`) is lower. Absent: every ADR is checked, as today. A file with no number is checked. An invalid value is reported, not silently ignored.
- Set it to `28` in this repository's `.maestro/config.yaml` (that key only). Check that `setup` preserves it when it rewrites the file.
- Document the key in `docs/workflow/ticket-commands.md`.

**Then, last:** one version bump, `npm version patch --no-git-tag-version`, after your last edit under `src/` or `resources/`, and `npm run verify` until green. A later edit under those folders needs another bump.

## Acceptance criteria

- A never-edited old agent text is refreshed and reported; an edited one is kept and reported; a second `setup` changes nothing.
- Item 2 done as above, or declined with the reason.
- The MCP tool returns an error for a refused setup.
- `node dist/cli.js ticket check` in this repository shows no `WARN K1` for ADRs 0010 to 0027.
- Version bumped once; `npm run verify` green, including `tests/budget.test.ts` and `tests/cycle-timings.test.ts`.

## Context

- `src/agents/seed.ts`, `src/agents/project.ts`, `src/setup/run.ts`, `src/skills/install.ts`, `src/mcp/tool.ts`, `src/ticket/records.ts`, `tests/ticket-records.test.ts`, `resources/agents/`.
- `docs/findings/internal/FIND-INT-035-*`, `FIND-INT-071-*`, `FIND-INT-073-*`. Methodology: `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`. Real git repositories in tests, no mocks. Documents in `en_US`.

## Constraints

- Allowed files: `src/`, `tests/`, `resources/`, `docs/workflow/`, `package.json` and `package-lock.json` (version only), `.maestro/config.yaml` (the one new key). Nothing else (not `.claude/`, not the rest of `.maestro/`, not the ticket folder).
- Do not run `maestro setup` on this repository: tests use temporary repositories.
- Do not commit, stage, push or open a PR. No mention of an AI anywhere.
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): none.
- Temporary files: only in the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- Truth stays in the repository: evidence goes in your returned report or `tests/`.
- If you reach about two thirds of your context, stop and report what is done and what is left.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
npm version patch --no-git-tag-version
npm run verify
node dist/cli.js ticket check
git status --short
```

## Expected output

Per item: files changed, red run and green run (counts), existing tests changed and why, decisions taken where this briefing was silent, anything left or out of scope.
