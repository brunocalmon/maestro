## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Add the `guard-fresh-session` hook: no Executor or Antagonist session is continued or reused (RNF-13).

## Acceptance criteria

1. A `SendMessage` call whose `tool_input.to` is the ID or the name of an `executor` or `antagonist` subagent of the same session is refused. The message states the rule, what was found and what to do (delegate to a new subagent with a new briefing).
2. What is recorded: on subagent start, the session ID, agent ID and agent type; on an `Agent` call, `tool_input.name` and `tool_input.subagent_type`. Only the types `executor` and `antagonist` matter, matched literally.
3. A message to a recipient with no record is allowed, as is one to any other agent type.
4. Inactive unless `workflow.enabled`. Outside git, with the config absent or unreadable, or with `maestro` missing or failing, the call is allowed; the last two cases warn.
5. The records live in the repository's common git directory, under `maestro/fresh-session/`, so linked worktrees share them and the working tree stays clean. A session ID or other value from the event never escapes that folder. Concurrent subagent starts lose no record.
6. The hooks are installed by `setup`, covered by `doctor` and by the hooks fallback text, like the other workflow hooks.
7. Tests with synthetic JSON events run the translated scripts, including the cases where nothing happens, and fail before the change.
8. `docs/workflow/enforcement-matrix.md` (row of the hook, and RNF-13) and `docs/workflow/spec.md` (§7.9 and gap L10; the part of L12 about this hook) say what is enforced and what still gets through. New patch version; `npm run verify` exits 0.

## Context

Follow the design of the other workflow guards: the script in `resources/hooks/<name>.md` only calls `maestro guard <name> <project-dir>` (see `resources/hooks/guard-pr-draft.md`); the rules are in `src/guards/`. `src/hooks/claude-code.ts` has no canonical event for `SubagentStart`; add one, and handle every other adapter that maps events. A hook file has one event, so recording and refusing may need more than one file; `guard-fresh-session` is the name of the one that refuses.

Verified on Claude Code 2.1.337 (https://code.claude.com/docs/en/hooks, https://code.claude.com/docs/en/sub-agents):

- `SubagentStart` input has `session_id`, `agent_id`, `agent_type`; it cannot block and fires again on resume.
- `SendMessage` with `to` set to an agent ID or name resumes a finished subagent.
- A name given to `Agent` is only seen on the `Agent` call.
- A `PreToolUse` hook refuses with exit 2; a crash with another code or a timeout lets the call through.

Known limits to state: the records can be edited or deleted; `disableAllHooks`; a type such as `plugin:executor` or a generic agent doing an executor's work does not match; pasting earlier output into a new briefing is not seen. Unverified: a user messaging a subagent from the UI, IDs after `claude --resume`, workflow, team and fork paths.

`scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. Write file content with the file edit tool. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, test counts, choices you made that this briefing did not, what gets through, out-of-scope problems.
