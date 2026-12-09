# Result 056 — executor

## Report

- `guard-ticket-branch` and `guard-approval-gate` added (2.1.70); rules in `src/guards/`, called by the new `maestro guard <name> <project-dir>`. `ticket-state.ts` is the one reader of the ticket state for the later hooks.
- Criteria 1 to 9 pass. 168 files, 1045 tests. Synthetic events only, no live Claude Code session. The NotebookEdit field was checked against the tool schema, not a documentation page.
- Gets through, branch guard: shell writes that are not commits; other commands that create commits and git aliases; commits by scripts, interpreters, `ssh`, `docker exec`; a directory the text does not give; MCP file tools; files under `.git/`.
- Gets through, approval gate: every shell command; detached HEAD; the agent can set `status: APPROVED` itself.
- Choices: a denial is printed with exit 0 and the script turns it into exit 2, so a failing or older `maestro` allows with a warning; the default branch is `origin/HEAD`, else `main` or `master`; a detached HEAD is denied by the branch guard; status is case-sensitive; ignored files are judged too.
- Out of scope: configured projects do not get the new hooks-fallback line; both hooks start node with the workflow off; the warning is likely visible only in the transcript.

## Maestro review

- Sources, wiring and matrix diff read.
- `npm run verify`: exit 0, 168 files, 1045 tests.
- Probe on a real repository and worktree: ten allow and deny cases as expected, including a commit after `]` in `commands[]` (denied: these hooks parse the event themselves). Measured about 130 ms per call per hook with the workflow off.
- Code graph: 25 changed functions, 0 affected flows, risk 0.50.
