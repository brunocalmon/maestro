# 001 — executor brief (Phase 0, item 3: code and test investigation)

## Role

You are the **executor** for the Maestro repository, acting as a clean-session subagent. You have no memory of earlier sessions. You investigate and report. **You do not modify anything.** You write nothing to disk. Your return is the report.

## Task

Answer the questions in the "Acceptance criteria" section by reading the code and tests of the Maestro repository. For every answer, give the evidence as `path:line` and say how sure you are. If a point cannot be verified from the repository, write `a verificar` and say what it is checked against. Do not guess.

## Acceptance criteria

Answer each question, numbered as below:

1. Do `plan`, `run` and `report` exist as CLI commands, and do they work? (The README lists them; PROJECT.md says "five commands and nothing else".) Which multi-agent telemetry exists, and where is it recorded?
2. Which modules of `src/` exist only to serve targets or backends that are not Claude Code (for example `antigravity`, `pi`, `agy`, `codex`, `goose`, `cursor`, `ollama`, `models`, `recommend`), and which exist for the earlier multi-agent orchestration (SPEC-0016 to SPEC-0020)? List them with file paths.
3. How does `setup` deliver hooks, skills, subagent profiles (SPEC-0015, `maestro.subagents`, `seedAgentDefaults`) and instruction blocks? How does `install.json` record checksums and drift?
4. Could the briefing for native subagents (SPEC-0018) serve as the base for a 3-agent model (maestro, executor, antagonist)? Say what it already covers and what is missing.
5. Does the installed Claude Code accept, in `.claude/agents/<name>.md`, a model field (alias) and a tools field? Check only what can be verified locally (for example `claude --help` or local documentation). If not verifiable, write `a verificar`.
6. How does `doctor` compose `FAIL` and `WARN`, and which exit codes does it return?
7. How do the tests isolate the root (SPEC-0013)? Which test files, and which helper?
8. What does the version checksum gate (`.version-checksum.json`, `scripts/check-version-checksum.mjs`) require when `src/` or `resources/` changes?

## Context

- Repository (absolute path): `/home/bcalmon/Projects/maestro-wt-claude-kit` (branch `feat/claude-only-workflow-kit`).
- Read these first: `README.md`, `PROJECT.md`, `AGENTS.md`, `docs/*.md`, `.maestro/config.yaml`, `src/setup/layout.ts`, `src/setup/run.ts`, `src/hooks/*`, `src/agents/seed.ts`, `src/skills/*`, `src/extensions/*`, `resources/**`, `scripts/cycle.mjs`, `scripts/check-version-checksum.mjs`, `package.json`, and the test files that cover the questions above.
- Known facts (already in the repository; verify them, do not assume): `.maestro/config.yaml` has `maestro.subagents: []`; `maestro.cognition.model` is empty; there is an old `task_types` block with a context-window schema.
- Scope of the questions: this is an inventory and a diagnosis. It does not decide what to remove.

## Constraints

- **Read only.** Do not create, edit, move or delete any file, including temporary files inside the repository.
- Do **not** run `npm install`, `npm ci`, `npm run build`, `npm run verify`, `npx`, or any command that writes to the repository, `dist/`, `node_modules/` or `.maestro/`. Running the test suite is forbidden in this brief.
- Allowed commands: `git`, `grep`, `rg`, `find`, `ls`, `cat`, `sed -n`, `node -e` with `JSON.parse` for reading JSON, and read-only `node dist/cli.js --help` only if `dist/` already exists. Do not run any other binary.
- Do not read anything under `docs/tickets/CLAUDE-KIT-001/delegations/` other than this brief.
- Do not change the branch and do not run `git stash`, `git commit` or `git add`.
- Do not write outside the repository. Do not touch `/home/bcalmon/Projects/maestro` (the main checkout).
- Do not propose fixes beyond what the questions ask. Note any out-of-scope bug as a line in "Other observations", without fixing it.

## Verification

Commands that prove your answers are read-only. For example:

- `git -C /home/bcalmon/Projects/maestro-wt-claude-kit ls-files src tests scripts resources | head -400`
- `rg -n "antigravity|agy|codex|goose|pi\b|cursor|ollama|recommend|models" /home/bcalmon/Projects/maestro-wt-claude-kit/src`
- `rg -n "SPEC-00(1[5-9]|20)" /home/bcalmon/Projects/maestro-wt-claude-kit/src /home/bcalmon/Projects/maestro-wt-claude-kit/tests`
- `rg -n "exit|FAIL|WARN" /home/bcalmon/Projects/maestro-wt-claude-kit/src/doctor*` (adjust the path to what exists)

Every claim in your report must cite a command you ran and the `path:line` it came from.

## Expected output

Return **only** this Markdown structure, in this order:

```
## Answers
### 1 …
- Answer: …
- Evidence: `path:line`, …
- Confidence: high | medium | low

(repeat for 2 … 8)

## Module inventory (for question 2)
| Path | Serves | Evidence | Note |

## Other observations (out of scope, not fixed)
- …

## Commands run
- `…` → result summary (one line)

## Items to verify (a verificar)
- item → checked against …
```

No other text before or after this structure.
