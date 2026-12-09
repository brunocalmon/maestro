# 006 — executor brief (Phase 1, inventory of category I, read only)

## Role

You are the **executor** for the Maestro repository, acting as a clean-session subagent. You have no memory of earlier sessions. You investigate and report. **You do not modify anything.** You write nothing to disk. Your return is the report.

## Task

Inventory the code, docs, tests and config that belong to the "remove from scope" category (category I) of the Claude-only cleanup. For every item, list where it is defined, who imports or uses it, which tests cover it, and the evidence. Do not decide what to delete; the human decides after reading the inventory.

## Acceptance criteria

Produce one inventory row per item below. Items:

- **A.** CLI commands `plan`, `run`, `report` (dispatch, handlers, help text, `USAGE_TOP` in `src/cli.ts`).
- **B.** Multi-agent telemetry (recording and reading paths, `src/delegation/run.ts` and any other).
- **C.** Non-Claude backends and targets: `src/backends/**`, `src/targets/antigravity.ts`, and any other target or backend module for `pi`, `agy`, `codex`, `goose`, `cursor`, `ollama` (list the exact files that exist).
- **D.** Local model code: `src/models/**`, and the `recommend` command if it uses it.
- **E.** The `task_types` block of `.maestro/config.yaml` and its readers in `src/` (search for `task_types`, `taskTypes`, `task_type`).
- **F.** `src/delegation/**` as a whole: list each file and say which of the items A–E it serves, and whether anything outside `src/delegation/**` and items A–E imports it.

For each item, report:

1. Files and symbols, as `path:line`.
2. Callers and importers, as `path:line` (outside the item itself).
3. Tests that exercise it, as `path` (and the test names when they are short).
4. Docs that describe it, as `path:line` (README, PROJECT.md, docs/, resources/).
5. Classification: `removable` (no caller outside the item), `coupled` (callers exist; list them), or `unclear` (say why).
6. Confidence: high | medium | low.

## Context

- Repository (absolute path): `/home/bcalmon/Projects/maestro-wt-claude-kit` (branch `feat/claude-only-workflow-kit`).
- Already verified by maestro (verify again, do not assume): `src/cli.ts:537-539` dispatches `plan`, `run`, `report`; `src/cli.ts:138-148` lists 8 commands in `USAGE_TOP`; `.maestro/config.yaml` has `maestro.subagents: []` and an old `task_types` block; `src/delegation/run.ts` records telemetry.
- Scope in the repository: `src/`, `resources/`, `docs/`, `scripts/`, `tests/`, and the root files. Out of scope: `node_modules/`, `.claude/skills/*` (vendored), `docs/findings/archived/`, `docs/archive/`. Do not report those as removable; if one of them is referenced, say so in "Other observations".
- This inventory feeds a later removal decision. Be complete: a missed caller can break the build.

## Constraints

- **Read only.** Do not create, edit, move or delete any file, including temporary files inside the repository.
- Do **not** run `npm install`, `npm ci`, `npm run build`, `npm run verify`, `npx`, or any test. Do not run any command that writes to the repository, `dist/`, `node_modules/` or `.maestro/`.
- Allowed commands: `git ls-files`, `git grep`, `git show`, `grep`, `rg`, `find`, `ls`, `cat`, `sed -n`, `wc -l`, `node -e` with `JSON.parse` for reading JSON.
- Do not read anything under `docs/tickets/CLAUDE-KIT-001/` except this brief.
- Do not change the branch and do not run `git stash`, `git commit` or `git add`.
- Do not write outside the repository. Do not touch `/home/bcalmon/Projects/maestro` (the main checkout).
- Do not propose fixes. Note any out-of-scope bug as a line in "Other observations", without fixing it.

## Verification

Every row must cite the command you ran that produced its evidence. Example commands:

- `git -C /home/bcalmon/Projects/maestro-wt-claude-kit ls-files src tests scripts resources docs`
- `rg -n "plan|run|report" /home/bcalmon/Projects/maestro-wt-claude-kit/src/cli.ts`
- `rg -n "task_types|taskTypes|task_type" /home/bcalmon/Projects/maestro-wt-claude-kit/src /home/bcalmon/Projects/maestro-wt-claude-kit/tests /home/bcalmon/Projects/maestro-wt-claude-kit/.maestro/config.yaml`
- `rg -n "from .*delegation|from .*backends|from .*models|antigravity" /home/bcalmon/Projects/maestro-wt-claude-kit/src /home/bcalmon/Projects/maestro-wt-claude-kit/tests`

## Expected output

Return **only** this Markdown structure, in this order:

```
## Inventory
### A — CLI commands plan, run, report
- Files and symbols: `path:line`, …
- Callers outside the item: `path:line`, … (or none)
- Tests: `path`, …
- Docs: `path:line`, …
- Classification: removable | coupled | unclear — reason
- Confidence: high | medium | low

(repeat for B to F)

## File list (category I candidates)
| Path | Item | Lines (wc -l) | Classification |

## Other observations (out of scope, not fixed)
- …

## Commands run
- `…` → result summary (one line)

## Items to verify (a verificar)
- item → checked against …
```

No other text before or after this structure.
