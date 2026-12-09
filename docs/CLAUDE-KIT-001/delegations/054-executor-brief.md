## Role

Executor, investigation. You have no earlier context. You write no file in any repository: work only in temporary directories made with `mktemp -d`.

## Task

Establish, from the Claude Code documentation and from the installed CLI (version 2.1.337), what hooks can rely on.

1. Input JSON and blocking semantics of: `PreToolUse` for file editing tools and for `Bash`; `Stop`, including the field that says a stop hook is already active and how to avoid an endless loop; `SubagentStart`.
2. Whether a hook can block the continuation of an existing subagent (for example `SendMessage` to an earlier agent, or a resume parameter of the delegating tool). Test it: (a) a `SubagentStart` hook records `agent_id` and `agent_type` in `.maestro/state/` of the temporary project; (b) a `PreToolUse` hook on the continuing tool reads the target, looks it up and denies when the type is `executor` or `antagonist`; (c) start a delegation, try to continue it, and confirm the block; (d) confirm a new delegation passes and an ordinary session is unaffected.

## Acceptance criteria

1. Each statement says whether it is documented (with URL) or observed (with the captured JSON), or unverified.
2. Task 2 ends in one verdict: feasible as a hook, not feasible, or not established, naming the step that failed.
3. For a feasible verdict: the events, matchers and fields a real hook needs, and the ways it can still be bypassed.

## Context

`maestro` installs project hooks in `.claude/settings.json` calling scripts in `.maestro/hooks/`. Run the test sessions with `claude -p` inside the temporary project, on a cheap model, with project hooks only. Agents named `executor` and `antagonist` can be defined in the temporary project's `.claude/agents/`.

## Constraints

Do not change user-level settings or anything in the real `HOME` (session transcripts written by the CLI itself are fine). Do not run `maestro setup`. No global installs. Do not use `--dangerously-skip-permissions`. Keep the test sessions few and short. If a hook or a permission blocks an action, do not work around it: report it.

## Verification

Show the captured hook input and the deny result.

## Expected output

At most 60 lines: facts per event with their source, the verdict of task 2, captured payloads (trimmed), and the temporary directories left behind.
