## Role

executor

## Task

Two features. Tests first (red, then green) for every change in `src/`.

**1. The person's alias.**
- Local state `.maestro/state/user.yaml` with `alias:` (the folder is already git ignored; keep it so in a project that runs `setup`).
- `maestro setup` writes it when absent: the value the person gives, else a suggestion slugged from `git config user.name`, else from the system login. Never the e-mail, in any case (also not when `user.name` looks like an e-mail). An existing file is never overwritten. Follow how `setup` already asks or takes flags; a run without a terminal must not hang, it takes the suggestion and reports it. Report the alias and how to change it.
- Document metadata: `maestro docs new` (`src/docs/record.ts`, the author lookup is one small function) takes `author` and `participants` from the alias, falling back to the current rule when there is no file or it is invalid. A valid alias is lowercase letters, digits and hyphens.
- No ticket id, folder, branch or PR naming changes, and no team roster: those are a later ticket.

**2. `maestro setup` outside Claude Code.** Today, with no evidence of a target, `runSetup` (`src/setup/run.ts`) returns `target ... ignored` with exit code 0. It must exit 1, write nothing, and say plainly that only Claude Code is supported, what was looked for, and how to force it (`--target claude-code`). Check the callers of `runSetup` (CLI, `doctor`, `task`) and the existing tests for code that relied on exit 0. `--dry-run` follows the same rule.
- Add a compatibility matrix `docs/workflow/compatibility.md`, linked from `docs/workflow/README.md`: what is portable (the CLI: `ticket`, `task`, `docs`, `guard`, `doctor`; `AGENTS.md` if the tool reads it; skills if the tool reads `.agents/skills`, not verified) and what is not (hooks, subagents, enforcement). A `generic` target is reserved and not built. Claim nothing about another tool that you did not verify.

**3. Small leftover.** The rules block in `src/extensions/router.ts` mentions the logbook: add that each entry carries a `Records:` line (`- Records: <paths>` or `- Records: none: <reason>`), if it fits in one short sentence.

## Acceptance criteria

- `setup` creates `user.yaml` once, never with an e-mail, and never overwrites it; `docs new` uses the alias.
- `setup` with no target evidence exits 1, writes nothing and prints the message; with `--target claude-code` it works as before.
- The matrix exists and is linked.
- Tests red before and green after; `npx tsc` passes; `npx vitest run` passes except the 5 tests of `tests/budget.test.ts` and `tests/cycle-timings.test.ts` (they need a record only `npm run verify` writes).

## Context

- `src/setup/run.ts` (`STATE_DIR`, `runSetup`), `src/cli.ts`, `src/docs/record.ts`, `src/extensions/router.ts`, `tests/setup-*.test.ts`, `tests/docs-record.test.ts`.
- Source of the decisions: `docs/rfcs/config-agents-skills-docs-lifecycle.md` ("Identity", "Other tools"). Methodology: `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`. Real git repositories in tests, no mocks. Documents in `en_US`.

## Constraints

- Allowed files: `src/setup/`, `src/cli.ts`, `src/docs/`, `src/extensions/router.ts`, `tests/`, `resources/`, `docs/workflow/`, `docs/adr/0028-docs-wiki-structure.md` (only if its `docs new` contract changes). Nothing else (not `.claude/`, `.maestro/`, the ticket folder).
- Do not run `maestro setup` on this repository: tests use temporary repositories.
- Do not bump the version and do not run `npm run build` or `npm run verify`. Use `npx tsc` and `npx vitest run`.
- Do not commit, stage, push or open a PR. No mention of an AI anywhere.
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): none.
- Temporary files: only in the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- Truth stays in the repository: evidence goes in your returned report or `tests/`.
- If you reach about two thirds of your context, stop and report what is done and what is left.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
npx tsc && npx vitest run
git status --short
```

## Expected output

Per item: files changed, red run and green run (counts), existing tests changed and why, decisions taken where this briefing was silent, anything left or out of scope.
