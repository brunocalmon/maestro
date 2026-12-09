# Brief 079 — executor (haiku), read only

Role: executor. Read only; change nothing, commit nothing, install nothing. Logs go to `/tmp` only if needed; every finding goes in your report.

Worktree: /home/bcalmon/Projects/maestro-wt-phase7 (branch feat/claude-kit-phase7). Never touch /home/bcalmon/Projects/maestro/.claude/worktrees/.

Context: we will add a deterministic `maestro task open` and `maestro task close` (FIND-INT-064, `docs/findings/internal/FIND-INT-064-phase-closing-mechanics-are-manual.md`). OPEN: on `main`, `main` equals `origin/main`, `verify` green on `main`, then branch and worktree. CLOSE: PR merged, `main` updated, `verify` green, then remove worktree, local branch, stale registration; never `.claude/worktrees/`.

Report, with file paths and line numbers:
1. How `src/cli.ts` registers a command (usage constants, `--help`, `CommandOutcome`, exit codes) and how a command is tested (`tests/`; name the closest example and how it injects environment, no mocks).
2. How `src/guards/` and `src/setup/` run git or shell commands (an injectable executor?), and which function to reuse.
3. How `.maestro/config.yaml` and `src/config/schema.ts` describe `workflow` settings, and whether a verify command is configured anywhere (else what `package.json` offers).
4. Where the rules block text lives (setup) and which words in `resources/skills/ticket-init` and `resources/skills/ticket-verify` describe opening and closing a phase.
5. Which existing docs or ADRs mention the worktree or phase transition (FIND-INT-016, 017).
Short, exact, no opinions on design.
