# Compatibility

[← Back to the docs](../README.md)

Only Claude Code is supported. This page says which parts work without it and
which do not. No other coding agent was tested with this kit, so every
statement about another tool below is a condition, not a promise.

The CLI needs Node.js 20 or newer and git.

## Matrix

"Run" means the command was run in a git repository with no `.claude/`
directory, from a plain shell. It does not mean another agent was tried.

| Part | Outside Claude Code | Checked |
|---|---|---|
| `maestro docs init`, `docs new`, `docs status` | Works | Run |
| `maestro docs migrate` | CLI over git | Not run |
| `maestro ticket init`, `ticket status`, `ticket check` | Works | Run |
| `maestro ticket progress set` | CLI over the ticket folder | Not run |
| `maestro task tmp` | Works | Run (`tmp new`) |
| `maestro task open`, `task close` | CLI over git; both need an `origin` remote, and `close` also asks `gh` whether the pull request was merged when git alone does not show it | Not run |
| `maestro doctor` | Runs, but what it diagnoses is the Claude Code setup: in a project without one it reports `FAIL` lines for the missing instructions | Run |
| `maestro guard <name> <dir>` | Runs, but it judges a hook event in the format Claude Code sends; without something that sends that event it guards nothing | Run by hand with a hand-written event |
| `AGENTS.md` | Usable only if the tool reads it. `maestro setup` writes it. Parts of its text name Claude Code agents and commands, and in another tool all of it is instruction only | Not verified in any other tool |
| Skills in `.agents/skills/` | Usable only if the tool reads that directory | Not verified in any other tool |
| Hooks | Not portable | |
| Subagents | Not portable | |
| Enforcement (what the hooks block or ask) | Not portable: nothing is blocked | |

## `maestro setup`

With no `.claude/` directory, `setup` exits 1, writes nothing and says that only
Claude Code is supported. `maestro setup --target claude-code` configures the
project for Claude Code anyway; it does not adapt the kit to another tool.

A `generic` target is reserved for later and is not built.
