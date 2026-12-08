# 063 — executor result: `guard-fresh-session`

Recorded by the maestro from the executor's report, then checked.

## Delivered (2.1.76)

- `guard-fresh-session` (on `SendMessage` and `Agent`) and `record-fresh-session` (on `SubagentStart`), rules in `src/guards/fresh-session.ts`.
- Canonical event `subagent-start`.
- Matrix and spec updated.

## Choices the briefing did not make

- One file per record, session and recipient hashed.
- A recorded name stays refused even if another type reuses it; records are never pruned; a running executor cannot be messaged either. Accepted by the maestro.
- A config that is absent or unreadable allows silently, like the other guards. Accepted.

## Not stopped

- Edited or deleted records, `disableAllHooks`, hook timeout or crash, `maestro` missing or failing, project outside git.
- Other agent types, and earlier output pasted into a new briefing.
- Unverified: a user messaging a subagent from the UI, IDs after `claude --resume`, workflow, team and fork paths.

## Reported

- Deviation: one comment edited with `sed` instead of the file edit tool; no block was involved.
- Already configured projects keep the old hooks fallback block (FIND-INT-044).
- Stale test title "lists the seven hooks" in `tests/mcp-tool-install.test.ts`.

## Maestro check

- `npm run verify`: exit 0, 175 files, 1287 tests.
- Probe on a temporary repository with a linked worktree: refusals by ID, by name and from the worktree; unknown recipient, other type, other session and workflow off allowed; working tree clean.
- Synthetic events only; a live session is still to be run.
