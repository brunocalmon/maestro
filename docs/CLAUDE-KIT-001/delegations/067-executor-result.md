# Result 067 — executor, can a hook `ask` be relied on (Claude Code 2.1.337)

Summary of the returned report, written by maestro. Sources are under https://code.claude.com/docs/en/ (hooks, permission-modes, sub-agents, permissions). The harness flagged the report for the words about bypassing permissions; it describes that mode and holds no instruction.

## Facts

- The hook input has `permission_mode`: `default`, `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions`. Subagent calls add `agent_id` and `agent_type`. Nothing shows a `-p` run, a permission host, or that bypass is available.
- Observed, `claude -p` with no permission host, first five modes, main, subagent and background subagent: the command was refused although an allow rule permits it.
- Observed, `-p` with a permission host, same modes (`dontAsk` too): the host was asked.
- Documented only, interactive terminal: a prompt in `default`, `acceptEdits`, `plan` and `auto`; a refusal in `dontAsk`. No prompt was seen on screen.
- `bypassPermissions`: unverified. A hook `deny` is documented to hold there. `plan` with bypass available: documented that planning commands can run unprompted.
- A permission host, a `PermissionRequest` hook or a mod can approve without a person, and the hook cannot detect them.
- A hook that crashes, times out or exits other than 0 or 2 lets the call through unless `onFailure: "block"` is set.

## Verdict

`ask` can be used in the interactive terminal on documentation, not yet on observation. `bypassPermissions` and `plan` should refuse. Software that answers prompts cannot be detected.

## Incidents

`guard-secrets` refused a listing of variable names; not retried another way. Test sessions were started from inside the executor's session with `CLAUDECODE` and `CLAUDE_CODE_ENTRYPOINT` removed. A plan-mode run wrote one plan file under the real `HOME` (`~/.claude/plans/this-is-a-permission-partitioned-origami-of-46458c7c-d560-4b58-bab2-22cb374f946d.md`), left in place. Temporary directories left: `/tmp/tmp.FFj8zwv1hz`, `/tmp/tmp.HSfmbzCVso`, `/tmp/tmp.uYWtQCLNcb`, `/tmp/tmp.IHw249UvgF`.
