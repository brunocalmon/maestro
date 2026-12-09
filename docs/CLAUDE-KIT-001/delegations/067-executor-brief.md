## Role

Executor, investigation. You have no earlier context. You write no file in any repository: work only in temporary directories made with `mktemp -d`.

## Task

Establish, from the Claude Code documentation and from the installed CLI, whether a project `PreToolUse` hook on `Bash` can make the person confirm one command, using `hookSpecificOutput.permissionDecision: "ask"`.

For each permission mode the installed CLI offers (default, accept edits, plan, auto, don't ask, bypass permissions, and any other), and for a command that an allow rule already permits: does a prompt reach a person, is the command refused, or does it run unasked? Cover the main session, a subagent, a background subagent and a non-interactive `claude -p` run. Also say what the hook input reports about the current mode (field name and values).

## Acceptance criteria

1. Each statement says whether it is documented (with URL), observed (with the evidence) or unverified.
2. It ends in one verdict: in which of these situations an `ask` can be relied on to never run the command without a person's confirmation, and in which it cannot.
3. Where it cannot be relied on, say whether the hook can tell from its input, so it can refuse there instead.

## Context

`maestro` installs project hooks in `.claude/settings.json` calling scripts in `.maestro/hooks/`. Use a harmless command in the test hook, such as `touch` of a marker file in the temporary project: whether the file appears shows whether it ran. Test sessions use a cheap model and project hooks only. Interactive prompts may be tested in a pseudo-terminal if a tool for that is already installed; otherwise mark those cases unverified.

## Constraints

Do not change user-level settings or anything in the real `HOME` (session transcripts written by the CLI itself are fine). Do not run `maestro setup`. No global installs. Do not use `--dangerously-skip-permissions` or `--permission-mode bypassPermissions`; take that mode from the documentation. Keep the test sessions few and short. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: report it.

## Verification

Show, for each observed case, the hook input (trimmed) and whether the marker appeared.

## Expected output

At most 50 lines: a table of mode against situation with the source of each cell, the verdict, and the temporary directories left behind.
