# Result 054 — executor, hook capabilities (Claude Code 2.1.337)

Summary of the returned report, written by maestro. Sources: https://code.claude.com/docs/en/hooks and https://code.claude.com/docs/en/sub-agents.

## Verdict

`guard-fresh-session` is feasible as a hook, if it tracks agent names as well as IDs. It is a guardrail, not a security boundary. Steps (a) to (d) of the test passed.

## Facts

- `PreToolUse`: `tool_input.command` for Bash; `file_path` (absolute) for Write and Edit. The NotebookEdit shape is unverified.
- Blocking: exit 0 with `hookSpecificOutput.permissionDecision: "deny"` and a reason, or exit 2 with stderr. A crash with another exit code, or a timeout, lets the call through. A `Bash` matcher also covers Monitor commands (documented).
- `Stop`: input has `stop_hook_active`; block with `{"decision":"block","reason":"..."}` and allow when it is `true`. Claude Code also ends the turn after 8 consecutive continuations. In `claude -p` the final result was only the reply after the block. Stop fired twice in one run with a background agent notification, both with `stop_hook_active: false`.
- `SubagentStart`: gives `agent_id` and `agent_type`; cannot block; fires again on resume.
- `SendMessage` with `to` set to an agent ID or name resumes a finished subagent. A name given to `Agent` is only seen on the `Agent` call (`tool_input.name`, `tool_input.subagent_type`).

## What the hook needs

`SubagentStart` records session, ID and type; `PreToolUse` on `Agent` records name and type; `PreToolUse` on `SendMessage` denies when `to` matches an executor or antagonist. The policy for an unknown `to` is not decided.

## Limits

State files can be edited or deleted; missing state lets the call through; `disableAllHooks` turns hooks off; agent types are matched literally (`plugin:executor` differs); pasting earlier output into a new delegation is not seen. Unverified: a user messaging a subagent from the UI, IDs after `claude --resume`, Workflow, team and fork paths.

## Incidents

`guard-secrets` refused a listing of environment variables, and a safety check refused a removal in a temporary directory; neither was worked around. Left behind: `/tmp/tmp.q5LjNhw0ZZ`, `/tmp/tmp.7MgyVY21ew`, and CLI transcripts for them.
