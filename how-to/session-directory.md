# How to: move a session to another directory

**When:** the work continues in another directory, for example a ticket's new worktree, and the project's hooks, skills and settings there must apply to the running session.

## Recommended: start a new session

Start a fresh session in the directory. It loads that directory's configuration from the start, and nothing is carried over except the project files and what you type into it.

```bash
cd /path/to/worktree && claude
```

## Second way: `/cd` inside the running session

The documentation names `/cd` as the way to move a session to another directory. Run this inside the running session, with the absolute path of the new directory:

```text
/cd /path/to/worktree
```

Claude Code keeps the conversation. From Claude Code 2.1.246 on, `/cd` applies the new directory's settings, hooks and skills to the running session. Before 2.1.246, the permissions page says, `/cd` did not apply them until you resumed the session.

It applies the new directory's permission rules, hooks, `env`, `.mcp.json` servers, plugins, skills, subagents and `CLAUDE.md`. It disconnects the old directory's project MCP servers. Directories added with `--add-dir` or `/add-dir` are kept.

According to the documentation, hooks that the move activates still receive `CLAUDE_PROJECT_DIR` set to the directory where the session started. Maestro's hooks are called through that variable, so after `/cd` they keep running the scripts and configuration of the start directory. If the start directory has no maestro kit, the new directory's maestro hooks do not run.

If the new directory is not trusted yet, Claude Code lists what its settings would activate. Review the list before you accept; if you decline, the session stays where it was.

## Verify

Run `/status` inside the session and check the `Setting sources` line for the project settings.
